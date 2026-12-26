import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpDown,
  ArrowUpToLine,
  BarChart3,
  CalendarClock,
  ChevronRight,
  Columns3,
  Eye,
  EyeOff,
  FoldVertical,
  Hash,
  Image as ImageIcon,
  Layers,
  List,
  Merge,
  MessageSquareQuote,
  Minus,
  Plus,
  Rows3,
  SlidersHorizontal,
  Sparkles,
  Star,
  Table2,
  Tag,
  Trash2,
  Workflow,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  ComponentType,
  LayoutId,
  ModularNode,
  Module,
  ModuleStyle,
  Slide,
  SlideComponent,
  SplitDirection,
  SubModule,
  TextAlign,
  VerticalAlign,
} from '../types/deck';
import {
  getLayoutDefinition,
  LAYOUT_RATIO_PRESETS,
  normalizeModuleWeights,
} from '../core/layouts';
import {
  analyzeLayoutSwitch,
  createId,
  deleteSubNodeById,
  findNodeById,
  getNodeBreadcrumb,
  MAX_SPLIT_DEPTH,
  mergeSubModulesIntoParent,
  splitModule,
  updateNodeById,
} from '../core/layoutSwitch';
import { ComponentEditor } from './ComponentEditors';

const COMPONENT_CATALOG: { type: ComponentType; label: string; Icon: typeof AlignLeft }[] = [
  { type: 'badges', label: 'Badges', Icon: Tag },
  { type: 'big-icon', label: 'Big Icon', Icon: Star },
  { type: 'callout', label: 'Callout', Icon: MessageSquareQuote },
  { type: 'chart', label: 'Chart', Icon: BarChart3 },
  { type: 'diagram', label: 'Diagram', Icon: Workflow },
  { type: 'divider', label: 'Divider', Icon: Minus },
  { type: 'icon-label', label: 'Icon + Label', Icon: Sparkles },
  { type: 'image', label: 'Image', Icon: ImageIcon },
  { type: 'key-value', label: 'Key-Value', Icon: List },
  { type: 'kpi', label: 'KPI Card', Icon: Hash },
  { type: 'progress-bar', label: 'Progress Bar', Icon: SlidersHorizontal },
  { type: 'spacer', label: 'Spacer', Icon: ArrowUpDown },
  { type: 'table', label: 'Table', Icon: Table2 },
  { type: 'text', label: 'Text', Icon: AlignLeft },
  { type: 'timeline', label: 'Timeline', Icon: CalendarClock },
];

const WEIGHT_OPTIONS = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5];

function createDefaultComponent(type: ComponentType): SlideComponent {
  const id = createId('cmp');
  switch (type) {
    case 'text':
      return {
        id,
        type: 'text',
        mode: 'bullets',
        content: '',
        bullets: ['First concise key point', 'Second supporting point'],
        fontSize: 'md',
      };
    case 'kpi':
      return {
        id,
        type: 'kpi',
        value: '25.4',
        unit: '%',
        label: 'Key performance metric',
        trend: 'up',
        trendText: '+4.2% QoQ',
      };
    case 'chart':
      return {
        id,
        type: 'chart',
        chartType: 'bar',
        title: 'Quarterly Comparison',
        labels: ['Q1', 'Q2', 'Q3', 'Q4'],
        series: [{ name: 'Actual', values: [24, 32, 38, 45] }],
        showLegend: true,
        showValues: true,
      };
    case 'table':
      return {
        id,
        type: 'table',
        headers: ['Item', 'Plan', 'Actual'],
        rows: [
          ['Revenue', '$120M', '$132M'],
          ['Cost', '$85M', '$81M'],
        ],
      };
    case 'image':
      return {
        id,
        type: 'image',
        dataUrl: '',
        caption: '',
        fit: 'contain',
      };
    case 'icon-label':
      return {
        id,
        type: 'icon-label',
        iconName: 'target',
        title: 'Key point',
        description: 'Brief business value or impact description.',
      };
    case 'big-icon':
      return {
        id,
        type: 'big-icon',
        iconName: 'target',
        showCaption: true,
        caption: 'Core Goal',
        size: 'lg',
      };
    case 'callout':
      return {
        id,
        type: 'callout',
        tone: 'info',
        label: 'KEY TAKEAWAY',
        text: 'Summarize the most important action or insight for this block.',
      };
    case 'progress-bar':
      return {
        id,
        type: 'progress-bar',
        tone: 'accent',
        items: [
          { label: 'Revenue target', value: 86, max: 100 },
          { label: 'Digital rollout', value: 64, max: 100 },
        ],
      };
    case 'badges':
      return {
        id,
        type: 'badges',
        items: [
          { text: 'Done', tone: 'success' },
          { text: 'In progress', tone: 'primary' },
          { text: 'High priority', tone: 'warning' },
        ],
      };
    case 'divider':
      return {
        id,
        type: 'divider',
        label: 'NEXT STEPS',
        align: 'left',
      };
    case 'diagram':
      return {
        id,
        type: 'diagram',
        diagramType: 'process',
        count: 4,
      };
    case 'spacer':
      return {
        id,
        type: 'spacer',
        size: 'md',
      };
    case 'timeline':
      return {
        id,
        type: 'timeline',
        direction: 'horizontal',
        showDate: true,
        items: [
          { date: 'Q1', title: 'Kickoff', description: 'Scope & plan', status: 'done' },
          { date: 'Q2', title: 'Build', description: 'Core delivery', status: 'in-progress' },
          { date: 'Q3', title: 'Launch', description: 'Rollout & KPIs', status: 'upcoming' },
        ],
      };
    case 'key-value':
      return {
        id,
        type: 'key-value',
        items: [
          { key: 'Owner', values: ['Strategy Team'] },
          { key: 'Budget', values: ['$240K'] },
          { key: 'Timeline', values: ['Q1–Q3 2027'] },
        ],
      };
  }
}

interface InspectorPanelProps {
  slide: Slide;
  selectedModuleId: string | null;
  selectedSubModuleId: string | null;
  onSelectModule: (moduleId: string) => void;
  onSelectSubModule: (subModuleId: string | null) => void;
  onUpdateSlide: (patch: Partial<Slide>) => void;
  onSwitchLayout: (targetLayoutId: LayoutId) => void;
  onUpdateModule: (moduleId: string, patch: Partial<Module>) => void;
  onError: (msg: string) => void;
  /** Incremented when user clicks a cell or component on the canvas */
  focusTarget?: { kind: 'cell' | 'component'; id: string; seq: number } | null;
}

export function InspectorPanel({
  slide,
  selectedModuleId,
  selectedSubModuleId,
  onSelectModule,
  onSelectSubModule,
  onUpdateSlide,
  onSwitchLayout,
  onUpdateModule,
  onError,
  focusTarget = null,
}: InspectorPanelProps) {
  const cellEditorRef = useRef<HTMLElement>(null);
  const [highlightedCmpId, setHighlightedCmpId] = useState<string | null>(null);

  useEffect(() => {
    if (!focusTarget) return;
    if (focusTarget.kind === 'component') {
      setHighlightedCmpId(focusTarget.id);
      const timer = window.setTimeout(() => {
        const el = cellEditorRef.current?.querySelector(
          `[data-component-id="${focusTarget.id}"]`
        );
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          cellEditorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 30);
      const clearTimer = window.setTimeout(() => {
        setHighlightedCmpId((prev) => (prev === focusTarget.id ? null : prev));
      }, 1500);
      return () => {
        window.clearTimeout(timer);
        window.clearTimeout(clearTimer);
      };
    }
    cellEditorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [focusTarget]);
  const [pendingLayout, setPendingLayout] = useState<{
    layoutId: LayoutId;
    fromCount: number;
    toCount: number;
    overflowTitle: string;
    overflowCount: number;
  } | null>(null);

  const rootIndex = Math.max(
    0,
    slide.modules.findIndex((m) => m.id === selectedModuleId)
  );
  const selectedModule = slide.modules[rootIndex] ?? slide.modules[0] ?? null;

  const lookup =
    selectedModule && selectedSubModuleId
      ? findNodeById(selectedModule, selectedSubModuleId)
      : null;

  const activeNode: ModularNode | null = lookup?.node ?? selectedModule;
  const activeDepth = lookup?.depth ?? 0;
  const activeParent = lookup?.parent ?? null;
  const isSubNode = activeDepth > 0 && activeNode !== null;

  const breadcrumb =
    selectedModule && activeNode
      ? getNodeBreadcrumb(selectedModule, rootIndex, activeNode.id)
      : [];

  const children = activeNode?.subModules ?? [];
  const hasChildren = children.length > 0;
  const canSplitFurther = activeDepth < MAX_SPLIT_DEPTH - 1;

  function commitRootUpdate(nextRoot: Module) {
    if (!selectedModule) return;
    onUpdateModule(selectedModule.id, {
      title: nextRoot.title,
      showTitle: nextRoot.showTitle,
      style: nextRoot.style,
      components: nextRoot.components,
      subModules: nextRoot.subModules,
      subDirection: nextRoot.subDirection,
      contentAlign: nextRoot.contentAlign,
      contentVAlign: nextRoot.contentVAlign,
      hideBorder: nextRoot.hideBorder,
      showSubDividers: nextRoot.showSubDividers,
    });
  }

  function mutateActiveNode(updater: (node: ModularNode) => ModularNode) {
    if (!selectedModule || !activeNode) return;
    commitRootUpdate(updateNodeById(selectedModule, activeNode.id, updater));
  }

  function handleSplit(direction?: SplitDirection) {
    if (!selectedModule || !activeNode) return;
    const targetDir = direction ?? activeNode.subDirection ?? 'vertical';
    const nextNode = splitModule(activeNode, targetDir);
    const nextRoot = updateNodeById(selectedModule, activeNode.id, () => nextNode);
    commitRootUpdate(nextRoot);
  }

  function handleMergeChildren() {
    if (!selectedModule || !activeNode) return;
    commitRootUpdate(updateNodeById(selectedModule, activeNode.id, (n) => mergeSubModulesIntoParent(n)));
  }

  function handleDeleteActiveSub() {
    if (!selectedModule || !isSubNode || !activeNode) return;
    const fallbackId = activeParent && activeParent.id !== selectedModule.id ? activeParent.id : null;
    commitRootUpdate(deleteSubNodeById(selectedModule, activeNode.id));
    onSelectSubModule(fallbackId);
  }

  function handleReorderActiveSub(dir: -1 | 1) {
    if (!selectedModule || !isSubNode || !activeNode || !activeParent) return;
    const siblings = activeParent.subModules ?? [];
    const idx = siblings.findIndex((c) => c.id === activeNode.id);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= siblings.length) return;
    const nextSiblings = [...siblings];
    [nextSiblings[idx], nextSiblings[nextIdx]] = [nextSiblings[nextIdx], nextSiblings[idx]];
    commitRootUpdate(
      updateNodeById(selectedModule, activeParent.id, (p) => ({
        ...p,
        subModules: nextSiblings,
      }))
    );
  }

  function handleAddComponent(type: ComponentType) {
    mutateActiveNode((n) => ({
      ...n,
      components: [...n.components, createDefaultComponent(type)],
    }));
  }

  function handleMoveComponent(idx: number, dir: -1 | 1) {
    if (!activeNode) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= activeNode.components.length) return;
    const next = [...activeNode.components];
    [next[idx], next[nextIdx]] = [next[nextIdx], next[idx]];
    mutateActiveNode((n) => ({ ...n, components: next }));
  }

  function handleUpdateModuleWeight(index: number, weight: number) {
    const def = getLayoutDefinition(slide.layoutId);
    const next = normalizeModuleWeights(def.slotCount, slide.moduleWeights);
    next[index] = weight;
    onUpdateSlide({ moduleWeights: next });
  }

  function handleLayoutClick(targetId: LayoutId) {
    if (targetId === slide.layoutId) return;
    const analysis = analyzeLayoutSwitch(slide, targetId);
    if (analysis.requiresConfirmation) {
      setPendingLayout({
        layoutId: targetId,
        fromCount: analysis.fromCount,
        toCount: analysis.toCount,
        overflowTitle: analysis.overflowModuleTitle || 'Last module',
        overflowCount: analysis.overflowComponentCount,
      });
      return;
    }
    onSwitchLayout(targetId);
  }

  function handleSlideRootSplit(direction: SplitDirection) {
    const root = slide.modules[0];
    if (!root) return;
    const baseRoot: Module =
      !root.subModules || root.subModules.length === 0
        ? { ...root, showTitle: false }
        : root;
    const nextRoot = splitModule(baseRoot, direction);
    onUpdateModule(root.id, {
      title: nextRoot.title,
      showTitle: nextRoot.showTitle,
      style: nextRoot.style,
      components: nextRoot.components,
      subModules: nextRoot.subModules,
      subDirection: nextRoot.subDirection,
      contentAlign: nextRoot.contentAlign,
      contentVAlign: nextRoot.contentVAlign,
      hideBorder: nextRoot.hideBorder,
      showSubDividers: nextRoot.showSubDividers,
    });
    onSelectModule(root.id);
    if (nextRoot.subModules && nextRoot.subModules.length > 0) {
      onSelectSubModule(nextRoot.subModules[nextRoot.subModules.length - 1].id);
    }
  }

  function handleSlideRootMerge() {
    const root = slide.modules[0];
    if (!root) return;
    const merged = mergeSubModulesIntoParent(root);
    onUpdateModule(root.id, {
      title: merged.title,
      showTitle: merged.showTitle,
      style: merged.style,
      components: merged.components,
      subModules: undefined,
      subDirection: undefined,
      showSubDividers: undefined,
    });
    onSelectModule(root.id);
    onSelectSubModule(null);
  }

  function handleSlideRootDirection(direction: SplitDirection) {
    const root = slide.modules[0];
    if (!root) return;
    onUpdateModule(root.id, { subDirection: direction });
  }

  function handleUpdateSlideRootChildWeight(childId: string, weight: number) {
    const root = slide.modules[0];
    if (!root || !root.subModules) return;
    const nextSubs = root.subModules.map((sm) => (sm.id === childId ? { ...sm, weight } : sm));
    onUpdateModule(root.id, { subModules: nextSubs });
  }

  function handleQuickSplitChild(childId: string, direction: SplitDirection) {
    const root = slide.modules[0];
    if (!root) return;
    const lookupChild = findNodeById(root, childId);
    if (!lookupChild) return;
    const nextRoot = updateNodeById(root, childId, (node) => splitModule(node, direction));
    onUpdateModule(root.id, { subModules: nextRoot.subModules });
    onSelectModule(root.id);
    const updatedChild = findNodeById(nextRoot, childId)?.node;
    if (updatedChild?.subModules && updatedChild.subModules.length > 0) {
      onSelectSubModule(updatedChild.subModules[updatedChild.subModules.length - 1].id);
    } else {
      onSelectSubModule(childId);
    }
  }

  function setSubtreeBorders(subs: SubModule[], hide: boolean): SubModule[] {
    return subs.map((sm) => ({
      ...sm,
      hideBorder: hide,
      ...(sm.subModules ? { subModules: setSubtreeBorders(sm.subModules, hide) } : {}),
    }));
  }

  function hasAnySubModules(): boolean {
    return slide.modules.some((m) => (m.subModules?.length ?? 0) > 0);
  }

  function areAllRootBordersHidden(): boolean {
    return slide.modules.length > 0 && slide.modules.every((m) => m.hideBorder === true);
  }

  function areAllCellBordersHidden(): boolean {
    const check = (subs: SubModule[]): boolean =>
      subs.every(
        (sm) => sm.hideBorder === true && (!sm.subModules || check(sm.subModules))
      );
    const rootsWithSubs = slide.modules.filter((m) => (m.subModules?.length ?? 0) > 0);
    return rootsWithSubs.length > 0 && rootsWithSubs.every((m) => check(m.subModules!));
  }

  function handleToggleLayoutBorders() {
    const nextHide = !areAllRootBordersHidden();
    onUpdateSlide({
      modules: slide.modules.map((m) => ({ ...m, hideBorder: nextHide })),
    });
  }

  function handleToggleAllCellBorders() {
    const nextHide = !areAllCellBordersHidden();
    onUpdateSlide({
      modules: slide.modules.map((m) =>
        m.subModules ? { ...m, subModules: setSubtreeBorders(m.subModules, nextHide) } : m
      ),
    });
  }

  const siblingIndex =
    isSubNode && activeParent
      ? (activeParent.subModules ?? []).findIndex((s) => s.id === activeNode.id)
      : -1;
  const siblingCount = isSubNode && activeParent ? (activeParent.subModules ?? []).length : 0;
  const siblingTotalWeight =
    isSubNode && activeParent
      ? (activeParent.subModules ?? []).reduce(
          (sum, sm) => sum + (sm.weight && sm.weight > 0 ? sm.weight : 1),
          0
        ) || 1
      : 1;
  const activeWeight =
    isSubNode && activeNode
      ? (activeNode as SubModule).weight && (activeNode as SubModule).weight! > 0
        ? (activeNode as SubModule).weight!
        : 1
      : 1;

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-slate-200 bg-white">
      <div className="flex border-b border-slate-200 text-xs font-semibold">
        <div className="flex items-center gap-1.5 px-3 py-2.5 text-slate-800">
          <Layers className="h-3.5 w-3.5 text-teal-600" />
          <span>Slide Inspector</span>
        </div>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-3.5">
        {/* Slide header metadata */}
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Slide Header
          </h3>
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-slate-500">
              Kicker
            </label>
            <input
              type="text"
              value={slide.kicker}
              onChange={(e) => onUpdateSlide({ kicker: e.target.value })}
              className="w-full rounded border border-slate-200 px-2 py-1 text-xs outline-none focus:border-teal-500"
            />
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-slate-500">
              Action Title
            </label>
            <textarea
              rows={2}
              value={slide.actionTitle}
              placeholder="Key takeaway for this slide..."
              onChange={(e) => onUpdateSlide({ actionTitle: e.target.value })}
              className="w-full rounded border border-slate-200 px-2 py-1 text-xs outline-none focus:border-teal-500"
            />
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-slate-500">
              Subtitle
            </label>
            <input
              type="text"
              value={slide.subtitle}
              onChange={(e) => onUpdateSlide({ subtitle: e.target.value })}
              className="w-full rounded border border-slate-200 px-2 py-1 text-xs outline-none focus:border-teal-500"
            />
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-slate-500">
              Source (Footer)
            </label>
            <input
              type="text"
              value={slide.source}
              placeholder="e.g. Q4 Financial Report"
              onChange={(e) => onUpdateSlide({ source: e.target.value })}
              className="w-full rounded border border-slate-200 px-2 py-1 text-xs outline-none focus:border-teal-500"
            />
          </div>
        </section>

        {/* Modular layout: active vertical & horizontal splitting */}
        <section className="space-y-2.5 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Layout
            </h3>
            {slide.layoutId === 'single' && (
              <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-teal-700">
                {(() => {
                  const root = slide.modules[0];
                  const subs = root?.subModules ?? [];
                  if (subs.length === 0) return 'Single cell';
                  return (root?.subDirection ?? 'vertical') === 'vertical'
                    ? `${subs.length} vertical`
                    : `${subs.length} horizontal`;
                })()}
              </span>
            )}
          </div>

          <div className={`grid gap-1.5 ${hasAnySubModules() ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button
              type="button"
              onClick={handleToggleLayoutBorders}
              className={`inline-flex items-center justify-center gap-1 rounded border px-2 py-1 text-[10px] font-medium transition-colors ${
                areAllRootBordersHidden()
                  ? 'border-slate-300 bg-slate-200 text-slate-700 hover:bg-slate-300'
                  : 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
              }`}
            >
              {areAllRootBordersHidden() ? (
                <>
                  <EyeOff className="h-3 w-3" /> Layout border: Off
                </>
              ) : (
                <>
                  <Eye className="h-3 w-3" /> Layout border: On
                </>
              )}
            </button>
            {hasAnySubModules() && (
              <button
                type="button"
                onClick={handleToggleAllCellBorders}
                className={`inline-flex items-center justify-center gap-1 rounded border px-2 py-1 text-[10px] font-medium transition-colors ${
                  areAllCellBordersHidden()
                    ? 'border-slate-300 bg-slate-200 text-slate-700 hover:bg-slate-300'
                    : 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                }`}
              >
                {areAllCellBordersHidden() ? (
                  <>
                    <EyeOff className="h-3 w-3" /> Cell borders: Off
                  </>
                ) : (
                  <>
                    <Eye className="h-3 w-3" /> Cell borders: On
                  </>
                )}
              </button>
            )}
          </div>

          {slide.layoutId === 'single' ? (
            (() => {
              const root = slide.modules[0];
              const subs = root?.subModules ?? [];
              const dir: SplitDirection = root?.subDirection ?? 'vertical';
              const totalChildW =
                subs.reduce((s, sm) => s + (sm.weight && sm.weight > 0 ? sm.weight : 1), 0) || 1;

              return (
                <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50/70 p-2.5">
                  {subs.length === 0 ? (
                    <>
                      <p className="text-[10.5px] leading-snug text-slate-600">
                        Starts as a <strong>single cell</strong>. Split{' '}
                        <strong>vertical</strong> or <strong>horizontal</strong> as needed.
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSlideRootSplit('vertical')}
                          className="inline-flex items-center justify-center gap-1 rounded-md bg-teal-600 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-700"
                        >
                          <Rows3 className="h-3.5 w-3.5" /> Vertical
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSlideRootSplit('horizontal')}
                          className="inline-flex items-center justify-center gap-1 rounded-md bg-slate-800 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-900"
                        >
                          <Columns3 className="h-3.5 w-3.5" /> Horizontal
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-1 rounded bg-slate-200/70 p-0.5">
                        <button
                          type="button"
                          onClick={() => handleSlideRootDirection('vertical')}
                          className={`inline-flex items-center justify-center gap-1 rounded py-1 text-[10.5px] font-semibold transition-colors ${
                            dir === 'vertical'
                              ? 'bg-teal-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Rows3 className="h-3 w-3" /> Vertical
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSlideRootDirection('horizontal')}
                          className={`inline-flex items-center justify-center gap-1 rounded py-1 text-[10.5px] font-semibold transition-colors ${
                            dir === 'horizontal'
                              ? 'bg-slate-800 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Columns3 className="h-3 w-3" /> Horizontal
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={subs.length >= 4}
                          onClick={() => handleSlideRootSplit(dir)}
                          className={`inline-flex flex-1 items-center justify-center gap-1 rounded px-2 py-1 text-[10.5px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40 ${
                            dir === 'vertical'
                              ? 'bg-teal-600 hover:bg-teal-700'
                              : 'bg-slate-800 hover:bg-slate-900'
                          }`}
                        >
                          <Plus className="h-3 w-3" />
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={handleSlideRootMerge}
                          className="inline-flex items-center justify-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Merge className="h-3 w-3" /> Merge
                        </button>
                      </div>

                      <div className="space-y-1.5 pt-0.5">
                        <div className="text-[10px] font-medium text-slate-500">
                          Ratio & split cells:
                        </div>
                        <div className="space-y-1.5">
                          {subs.map((sm, idx) => {
                            const wt = sm.weight && sm.weight > 0 ? sm.weight : 1;
                            const isActiveChild = selectedSubModuleId === sm.id;
                            const nestedCount = sm.subModules?.length ?? 0;
                            const nestedDir = sm.subDirection ?? 'vertical';
                            return (
                              <div
                                key={sm.id}
                                className={`space-y-1 rounded border px-2 py-1.5 ${
                                  isActiveChild
                                    ? 'border-teal-500 bg-teal-50/70'
                                    : 'border-slate-200 bg-white'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSelectModule(root.id);
                                      onSelectSubModule(sm.id);
                                    }}
                                    className="min-w-0 truncate text-[10.5px] font-semibold text-slate-700 hover:text-teal-800"
                                  >
                                    Cell #{idx + 1} ({Math.round((wt / totalChildW) * 100)}%)
                                    {nestedCount > 0 && (
                                      <span className="ml-1 text-[9.5px] font-normal text-slate-500">
                                        · {nestedCount} {nestedDir === 'vertical' ? 'V' : 'H'}
                                      </span>
                                    )}
                                  </button>
                                  <select
                                    value={String(wt)}
                                    onChange={(e) =>
                                      handleUpdateSlideRootChildWeight(sm.id, Number(e.target.value))
                                    }
                                    className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 text-[9.5px] outline-none focus:border-teal-500"
                                  >
                                    {WEIGHT_OPTIONS.map((opt) => (
                                      <option key={opt} value={String(opt)}>
                                        {opt}×
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleQuickSplitChild(sm.id, 'vertical')}
                                    className="inline-flex flex-1 items-center justify-center gap-0.5 rounded bg-teal-600 px-1.5 py-0.5 text-[9.5px] font-semibold text-white hover:bg-teal-700"
                                  >
                                    <Rows3 className="h-2.5 w-2.5" /> Vertical
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickSplitChild(sm.id, 'horizontal')}
                                    className="inline-flex flex-1 items-center justify-center gap-0.5 rounded bg-slate-800 px-1.5 py-0.5 text-[9.5px] font-semibold text-white hover:bg-slate-900"
                                  >
                                    <Columns3 className="h-2.5 w-2.5" /> Horizontal
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })()
          ) : (
            (() => {
              const def = getLayoutDefinition(slide.layoutId);
              const weights = normalizeModuleWeights(def.slotCount, slide.moduleWeights);
              const totalW = weights.reduce((s, v) => s + v, 0) || 1;
              const presets = LAYOUT_RATIO_PRESETS[slide.layoutId] ?? [];
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-2">
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-semibold text-slate-800">
                        {def.name}
                      </div>
                      <div className="text-[9.5px] text-slate-500">
                        {def.slotCount} modules (legacy layout)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLayoutClick('single')}
                      className="shrink-0 rounded border border-teal-500 bg-white px-2 py-1 text-[10px] font-semibold text-teal-700 hover:bg-teal-50"
                    >
                      Convert to 1 Cell
                    </button>
                  </div>

                  {/* Asymmetric module ratio controls */}
                  <div className="space-y-1.5 rounded-md border border-slate-200 bg-slate-50/70 p-2">
                    <span className="text-[10.5px] font-semibold text-slate-700">
                      Module Ratio
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {presets.map((preset) => {
                        const isActive =
                          preset.weights.length === weights.length &&
                          preset.weights.every((val, i) => Math.abs(val - weights[i]) < 0.01);
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => onUpdateSlide({ moduleWeights: [...preset.weights] })}
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                              isActive
                                ? 'border-teal-500 bg-teal-600 text-white'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-teal-400 hover:text-teal-800'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-4 gap-1 pt-0.5">
                      {weights.map((wt, idx) => (
                        <div key={idx} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[9.5px] text-slate-500">
                            <span className="font-semibold">#{idx + 1}</span>
                            <span>{Math.round((wt / totalW) * 100)}%</span>
                          </div>
                          <select
                            value={String(wt)}
                            onChange={(e) => handleUpdateModuleWeight(idx, Number(e.target.value))}
                            className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px] outline-none focus:border-teal-500"
                          >
                            {WEIGHT_OPTIONS.map((opt) => (
                              <option key={opt} value={String(opt)}>
                                {opt}×
                              </option>
                            ))}
                            {!WEIGHT_OPTIONS.includes(wt) && <option value={String(wt)}>{wt}×</option>}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </section>

        {/* Active Cell Editor (redundant "Selected Module" header & tabs removed) */}
        <section ref={cellEditorRef} className="scroll-mt-3 space-y-2.5 border-t border-slate-100 pt-4">
          {/* Recursive breadcrumb trail */}
          {breadcrumb.length > 1 && (
            <div className="flex flex-wrap items-center gap-0.5 rounded-md border border-teal-200/80 bg-teal-50/60 px-2 py-1 text-[10px]">
              {breadcrumb.map((item, bi) => {
                const isLast = bi === breadcrumb.length - 1;
                return (
                  <span key={item.id} className="inline-flex items-center gap-0.5">
                    {bi > 0 && <ChevronRight className="h-3 w-3 text-teal-500" />}
                    <button
                      type="button"
                      onClick={() => onSelectSubModule(bi === 0 ? null : item.id)}
                      className={`rounded px-1 py-0.5 ${
                        isLast
                          ? 'bg-teal-600 font-bold text-white'
                          : 'font-medium text-teal-800 hover:bg-teal-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          {activeNode && (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5">
              {/* Sub-node quick actions (reorder / delete / ratio) */}
              {isSubNode && (
                <div className="flex items-center justify-between gap-1 border-b border-slate-200 pb-2">
                  <span className="text-[10.5px] font-bold text-teal-900">
                    Cell ({Math.round((activeWeight / siblingTotalWeight) * 100)}%)
                  </span>
                  <div className="flex items-center gap-1">
                    <select
                      value={String(activeWeight)}
                      onChange={(e) =>
                        mutateActiveNode((n) => ({
                          ...n,
                          weight: Number(e.target.value),
                        }))
                      }
                      title="Relative size in parent"
                      className="rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px] outline-none focus:border-teal-500"
                    >
                      {WEIGHT_OPTIONS.map((opt) => (
                        <option key={opt} value={String(opt)}>
                          {opt}×
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={siblingIndex <= 0}
                      onClick={() => handleReorderActiveSub(-1)}
                      className="rounded border border-slate-200 bg-white p-0.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={siblingIndex >= siblingCount - 1}
                      onClick={() => handleReorderActiveSub(1)}
                      className="rounded border border-slate-200 bg-white p-0.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={siblingCount <= 1}
                      onClick={handleDeleteActiveSub}
                      className="rounded border border-slate-200 bg-white p-0.5 text-slate-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )}

              <div>
                <div className="mb-0.5 flex items-center justify-between gap-2">
                  <label className="text-[10px] font-medium text-slate-500">
                    Title
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      mutateActiveNode((n) => ({
                        ...n,
                        showTitle: n.showTitle === false ? true : false,
                      }))
                    }
                    className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                      activeNode.showTitle === false
                        ? 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        : 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                    }`}
                  >
                    {activeNode.showTitle === false ? (
                      <>
                        <EyeOff className="h-3 w-3" /> Hidden
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> Shown
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="text"
                  disabled={activeNode.showTitle === false}
                  value={activeNode.title}
                  onChange={(e) => mutateActiveNode((n) => ({ ...n, title: e.target.value }))}
                  className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs outline-none focus:border-teal-500 disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>

              <div>
                <div className="mb-0.5 flex items-center justify-between gap-2">
                  <label className="text-[10px] font-medium text-slate-500">
                    Style
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      mutateActiveNode((n) => ({
                        ...n,
                        hideBorder: !n.hideBorder,
                      }))
                    }
                    className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                      activeNode.hideBorder
                        ? 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        : 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                    }`}
                  >
                    {activeNode.hideBorder ? (
                      <>
                        <EyeOff className="h-3 w-3" /> Border off
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> Border on
                      </>
                    )}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: 'card', label: 'Card' },
                      { id: 'tinted', label: 'Tinted' },
                    ] as { id: ModuleStyle; label: string }[]
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => mutateActiveNode((n) => ({ ...n, style: st.id }))}
                      className={`rounded border px-1.5 py-1 text-[10.5px] font-medium ${
                        activeNode.style === st.id
                          ? 'border-teal-500 bg-teal-50 text-teal-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Recursive sub-module split controls */}
              <div className="space-y-2 rounded-md border border-slate-200 bg-white p-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-700">
                    {(activeNode.subDirection ?? 'vertical') === 'horizontal' ? (
                      <Columns3 className="h-3.5 w-3.5 text-teal-600" />
                    ) : (
                      <Rows3 className="h-3.5 w-3.5 text-teal-600" />
                    )}
                    Split Cell
                  </span>

                  {hasChildren ? (
                    <button
                      type="button"
                      onClick={handleMergeChildren}
                      className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Merge className="h-3 w-3" /> Merge
                    </button>
                  ) : canSplitFurther ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleSplit('vertical')}
                        className="inline-flex items-center gap-0.5 rounded bg-teal-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-teal-700"
                      >
                        <Rows3 className="h-3 w-3" /> Vertical
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSplit('horizontal')}
                        className="inline-flex items-center gap-0.5 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-slate-900"
                      >
                        <Columns3 className="h-3 w-3" /> Horizontal
                      </button>
                    </div>
                  ) : (
                    <span className="text-[9.5px] text-slate-400">Max depth</span>
                  )}
                </div>

                {hasChildren && (() => {
                  const dir = activeNode.subDirection ?? 'vertical';
                  const totalChildW =
                    children.reduce((s, sm) => s + (sm.weight && sm.weight > 0 ? sm.weight : 1), 0) || 1;
                  return (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-1 rounded bg-slate-100 p-0.5">
                        <button
                          type="button"
                          onClick={() => mutateActiveNode((n) => ({ ...n, subDirection: 'vertical' }))}
                          className={`inline-flex items-center justify-center gap-1 rounded py-1 text-[10px] font-semibold transition-colors ${
                            dir === 'vertical'
                              ? 'bg-teal-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Rows3 className="h-3 w-3" /> Vertical
                        </button>
                        <button
                          type="button"
                          onClick={() => mutateActiveNode((n) => ({ ...n, subDirection: 'horizontal' }))}
                          className={`inline-flex items-center justify-center gap-1 rounded py-1 text-[10px] font-semibold transition-colors ${
                            dir === 'horizontal'
                              ? 'bg-slate-800 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Columns3 className="h-3 w-3" /> Horizontal
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {children.map((sm, si) => {
                          const w = sm.weight && sm.weight > 0 ? sm.weight : 1;
                          return (
                            <button
                              key={sm.id}
                              type="button"
                              onClick={() => onSelectSubModule(sm.id)}
                              className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800"
                            >
                              Cell #{si + 1} ({Math.round((w / totalChildW) * 100)}%)
                            </button>
                          );
                        })}
                        {children.length < 4 && (
                          <button
                            type="button"
                            onClick={() => handleSplit(dir)}
                            className="inline-flex items-center gap-0.5 rounded border border-dashed border-teal-400 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 hover:bg-teal-50"
                          >
                            <Plus className="h-2.5 w-2.5" /> Add
                          </button>
                        )}
                      </div>
                      {children.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            mutateActiveNode((n) => ({
                              ...n,
                              showSubDividers: !n.showSubDividers,
                            }))
                          }
                          className={`inline-flex w-full items-center justify-center gap-1 rounded border px-2 py-1 text-[10px] font-medium transition-colors ${
                            activeNode.showSubDividers
                              ? 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {activeNode.showSubDividers ? (
                            <>
                              <Eye className="h-3 w-3" /> Cell dividers: On
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3 w-3" /> Cell dividers: Off
                            </>
                          )}
                        </button>
                      )}
                      {(() => {
                        const anyVisible = children.some((c) => c.showTitle !== false);
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              mutateActiveNode((n) => ({
                                ...n,
                                subModules: (n.subModules ?? []).map((sm) => ({
                                  ...sm,
                                  showTitle: !anyVisible,
                                })),
                              }))
                            }
                            className="inline-flex w-full items-center justify-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-100"
                          >
                            {anyVisible ? (
                              <>
                                <EyeOff className="h-3 w-3" /> Hide child titles
                              </>
                            ) : (
                              <>
                                <Eye className="h-3 w-3" /> Show child titles
                              </>
                            )}
                          </button>
                        );
                      })()}
                    </div>
                  );
                })()}
              </div>

              {/* Leaf component editor (only shown when this node is not split into children) */}
              {!hasChildren && (
                <>
                  {/* Content position / alignment inside cell */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-medium text-slate-500">
                      Content Position
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="grid grid-cols-3 rounded border border-slate-200 bg-white p-0.5">
                        {(
                          [
                            { id: 'left', label: 'Left', Icon: AlignLeft },
                            { id: 'center', label: 'Center', Icon: AlignCenter },
                            { id: 'right', label: 'Right', Icon: AlignRight },
                          ] as { id: TextAlign; label: string; Icon: typeof AlignLeft }[]
                        ).map(({ id, label, Icon }) => {
                          const active = (activeNode.contentAlign ?? 'left') === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              title={`Align ${label}`}
                              onClick={() => mutateActiveNode((n) => ({ ...n, contentAlign: id }))}
                              className={`flex items-center justify-center rounded py-1 text-[9.5px] font-medium transition-colors ${
                                active
                                  ? 'bg-teal-600 text-white'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              <Icon className="h-3 w-3" />
                            </button>
                          );
                        })}
                      </div>
                      <div className="grid grid-cols-3 rounded border border-slate-200 bg-white p-0.5">
                        {(
                          [
                            { id: 'top', label: 'Top', Icon: ArrowUpToLine },
                            { id: 'middle', label: 'Middle', Icon: FoldVertical },
                            { id: 'bottom', label: 'Bottom', Icon: ArrowDownToLine },
                          ] as { id: VerticalAlign; label: string; Icon: typeof ArrowUpToLine }[]
                        ).map(({ id, label, Icon }) => {
                          const active = (activeNode.contentVAlign ?? 'top') === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              title={`Align ${label}`}
                              onClick={() => mutateActiveNode((n) => ({ ...n, contentVAlign: id }))}
                              className={`flex items-center justify-center rounded py-1 text-[9.5px] font-medium transition-colors ${
                                active
                                  ? 'bg-slate-800 text-white'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              <Icon className="h-3 w-3" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-slate-500">
                      Add Component (A–Z)
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {COMPONENT_CATALOG.map(({ type, label, Icon }) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => handleAddComponent(type)}
                          className="flex flex-col items-center gap-0.5 rounded border border-slate-200 bg-white px-1 py-1.5 text-[10px] font-medium text-slate-700 hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800"
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {activeNode.components.length === 0 ? (
                      <p className="py-2 text-center text-[11px] text-slate-400">
                        No components yet. Select one above to add.
                      </p>
                    ) : (
                      activeNode.components.map((cmp, ci) => {
                        const label =
                          COMPONENT_CATALOG.find((c) => c.type === cmp.type)?.label ?? cmp.type;
                        const isHighlighted = highlightedCmpId === cmp.id;
                        return (
                          <div
                            key={cmp.id}
                            data-component-id={cmp.id}
                            className={`scroll-mt-4 rounded-md border bg-white p-2 shadow-2xs transition-shadow ${
                              isHighlighted
                                ? 'border-teal-500 ring-2 ring-teal-500/40'
                                : 'border-slate-200'
                            }`}
                          >
                            <div className="mb-1.5 flex items-center justify-between border-b border-slate-100 pb-1">
                              <span className="text-[10.5px] font-bold text-slate-700">{label}</span>
                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  disabled={ci === 0}
                                  onClick={() => handleMoveComponent(ci, -1)}
                                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={ci === activeNode.components.length - 1}
                                  onClick={() => handleMoveComponent(ci, 1)}
                                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    mutateActiveNode((n) => ({
                                      ...n,
                                      components: n.components.filter((c) => c.id !== cmp.id),
                                    }))
                                  }
                                  className="rounded p-0.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>

                            <ComponentEditor
                              component={cmp}
                              onChange={(updated) =>
                                mutateActiveNode((n) => ({
                                  ...n,
                                  components: n.components.map((item) =>
                                    item.id === cmp.id ? updated : item
                                  ),
                                }))
                              }
                              onError={onError}
                            />
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Confirmation dialog for reducing top-level modules */}
      {pendingLayout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-4 shadow-xl">
            <h4 className="text-sm font-bold text-slate-900">
              Merge {pendingLayout.fromCount} modules into {pendingLayout.toCount}?
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              <strong>"{pendingLayout.overflowTitle}"</strong> (and any following modules) contain{' '}
              <strong>{pendingLayout.overflowCount} component(s)</strong>. They will be merged into
              the last remaining cell so no content is lost.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingLayout(null)}
                className="rounded border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onSwitchLayout(pendingLayout.layoutId);
                  setPendingLayout(null);
                }}
                className="rounded bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
              >
                Merge & Switch
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
