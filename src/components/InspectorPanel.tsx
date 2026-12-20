import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  BarChart3,
  ChevronRight,
  Columns3,
  Eye,
  EyeOff,
  Hash,
  Image as ImageIcon,
  Layers,
  ListOrdered,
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
} from 'lucide-react';
import { useState } from 'react';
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
} from '../types/deck';
import {
  getLayoutDefinition,
  LAYOUT_DEFINITIONS,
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
  { type: 'text', label: 'Văn bản', Icon: AlignLeft },
  { type: 'kpi', label: 'Thẻ KPI', Icon: Hash },
  { type: 'chart', label: 'Biểu đồ', Icon: BarChart3 },
  { type: 'table', label: 'Bảng gọn', Icon: Table2 },
  { type: 'image', label: 'Hình ảnh', Icon: ImageIcon },
  { type: 'icon-label', label: 'Icon + nhãn', Icon: Sparkles },
  { type: 'big-icon', label: 'Icon lớn', Icon: Star },
  { type: 'callout', label: 'Kết luận', Icon: MessageSquareQuote },
  { type: 'progress-bar', label: 'Tiến độ', Icon: SlidersHorizontal },
  { type: 'badges', label: 'Nhãn TT', Icon: Tag },
  { type: 'divider', label: 'Phân cách', Icon: Minus },
  { type: 'mini-steps', label: 'Quy trình', Icon: ListOrdered },
];

const WEIGHT_OPTIONS = [0.5, 1, 1.5, 2, 3, 4];

function createDefaultComponent(type: ComponentType): SlideComponent {
  const id = createId('cmp');
  switch (type) {
    case 'text':
      return {
        id,
        type: 'text',
        mode: 'bullets',
        content: '',
        bullets: ['Ý chính ngắn gọn thứ nhất', 'Ý chính hỗ trợ thứ hai'],
        fontSize: 'md',
      };
    case 'kpi':
      return {
        id,
        type: 'kpi',
        value: '25,4',
        unit: '%',
        label: 'Chỉ số hiệu suất chính',
        trend: 'up',
        trendText: '+4,2% so với quý trước',
      };
    case 'chart':
      return {
        id,
        type: 'chart',
        chartType: 'bar',
        title: 'So sánh theo quý',
        labels: ['Q1', 'Q2', 'Q3', 'Q4'],
        series: [{ name: 'Thực tế', values: [24, 32, 38, 45] }],
        showLegend: true,
        showValues: true,
      };
    case 'table':
      return {
        id,
        type: 'table',
        headers: ['Hạng mục', 'Kế hoạch', 'Thực tế'],
        rows: [
          ['Doanh thu', '120 tỷ', '132 tỷ'],
          ['Chi phí', '85 tỷ', '81 tỷ'],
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
        title: 'Luận điểm trọng tâm',
        description: 'Mô tả ngắn gọn giá trị hoặc tác động kinh doanh.',
      };
    case 'big-icon':
      return {
        id,
        type: 'big-icon',
        iconName: 'target',
        showCaption: true,
        caption: 'Mục tiêu chính',
        size: 'lg',
      };
    case 'callout':
      return {
        id,
        type: 'callout',
        tone: 'info',
        label: 'KẾT LUẬN CHÍNH',
        text: 'Tóm tắt hành động hoặc thông điệp quan trọng nhất của khối nội dung này.',
      };
    case 'progress-bar':
      return {
        id,
        type: 'progress-bar',
        tone: 'accent',
        items: [
          { label: 'Mục tiêu doanh thu', value: 86, max: 100 },
          { label: 'Tiến độ chuyển đổi số', value: 64, max: 100 },
        ],
      };
    case 'badges':
      return {
        id,
        type: 'badges',
        items: [
          { text: 'Hoàn thành', tone: 'success' },
          { text: 'Đang triển khai', tone: 'primary' },
          { text: 'Ưu tiên cao', tone: 'warning' },
        ],
      };
    case 'divider':
      return {
        id,
        type: 'divider',
        label: 'HÀNH ĐỘNG ĐỀ XUẤT',
        align: 'left',
      };
    case 'mini-steps':
      return {
        id,
        type: 'mini-steps',
        direction: 'horizontal',
        items: [
          { title: 'Khảo sát', description: 'Đánh giá hiện trạng' },
          { title: 'Thiết kế', description: 'Chốt giải pháp & KPI' },
          { title: 'Triển khai', description: 'Thực thi & đo lường' },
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
}: InspectorPanelProps) {
  const [pendingLayout, setPendingLayout] = useState<{
    layoutId: LayoutId;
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
        overflowTitle: analysis.overflowModuleTitle || 'Cấu phần cuối',
        overflowCount: analysis.overflowComponentCount,
      });
      return;
    }
    onSwitchLayout(targetId);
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
          <span>Thiết kế Slide & Cấu phần</span>
        </div>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-3.5">
        {/* Slide header metadata */}
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Đại ý slide (Chuẩn báo cáo)
          </h3>
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-slate-500">
              Nhãn chủ đề (Kicker)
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
              Tiêu đề hành động (Action Title)
            </label>
            <textarea
              rows={2}
              value={slide.actionTitle}
              placeholder="Kết luận chính mà người đọc cần nhớ..."
              onChange={(e) => onUpdateSlide({ actionTitle: e.target.value })}
              className="w-full rounded border border-slate-200 px-2 py-1 text-xs outline-none focus:border-teal-500"
            />
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-slate-500">
              Ngữ cảnh / Tiêu đề phụ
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
              Nguồn dữ liệu (Footer)
            </label>
            <input
              type="text"
              value={slide.source}
              placeholder="Ví dụ: Báo cáo tài chính Q4/2026"
              onChange={(e) => onUpdateSlide({ source: e.target.value })}
              className="w-full rounded border border-slate-200 px-2 py-1 text-xs outline-none focus:border-teal-500"
            />
          </div>
        </section>

        {/* Layout selector */}
        <section className="space-y-2 border-t border-slate-100 pt-4">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Bố cục mô-đun (3–4 cấu phần)
          </h3>
          <div className="grid grid-cols-2 gap-1.5">
            {LAYOUT_DEFINITIONS.map((layout) => {
              const active = slide.layoutId === layout.id;
              return (
                <button
                  key={layout.id}
                  type="button"
                  onClick={() => handleLayoutClick(layout.id)}
                  className={`rounded-md border px-2 py-1.5 text-left text-[11px] transition-colors ${
                    active
                      ? 'border-teal-500 bg-teal-50 font-semibold text-teal-900'
                      : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="truncate">{layout.name}</div>
                  <div className="text-[9.5px] font-normal text-slate-500">
                    {layout.slotCount} cấu phần
                  </div>
                </button>
              );
            })}
          </div>

          {/* Asymmetric module ratio controls */}
          {(() => {
            const def = getLayoutDefinition(slide.layoutId);
            const weights = normalizeModuleWeights(def.slotCount, slide.moduleWeights);
            const totalW = weights.reduce((s, v) => s + v, 0) || 1;
            const presets = LAYOUT_RATIO_PRESETS[slide.layoutId] ?? [];
            return (
              <div className="space-y-1.5 rounded-md border border-slate-200 bg-slate-50/70 p-2">
                <span className="text-[10.5px] font-semibold text-slate-700">
                  Tỷ lệ cấu phần (không đối xứng)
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
            );
          })()}
        </section>

        {/* Active Module / Nested Sub-module Editor */}
        <section className="space-y-2.5 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Cấu phần đang chọn
            </h3>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-medium text-slate-500">
              Cấp {activeDepth + 1}/{MAX_SPLIT_DEPTH}
            </span>
          </div>

          {/* Root module tabs */}
          <div className="flex flex-wrap gap-1">
            {slide.modules.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onSelectModule(m.id);
                  onSelectSubModule(null);
                }}
                className={`rounded px-2 py-1 text-[11px] font-semibold transition-colors ${
                  selectedModule?.id === m.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                #{idx + 1}
              </button>
            ))}
          </div>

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
                    Ô con ({Math.round((activeWeight / siblingTotalWeight) * 100)}%)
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
                      title="Tỷ lệ kích thước trong khung cha"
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
                    {isSubNode ? 'Tiêu đề ô con' : 'Tiêu đề cấu phần (1 ý phụ)'}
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
                        <EyeOff className="h-3 w-3" /> Đang ẩn
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> Đang hiện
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
                <label className="mb-0.5 block text-[10px] font-medium text-slate-500">
                  Kiểu khung trình bày
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'card', label: 'Thẻ viền' },
                      { id: 'tinted', label: 'Nền nhẹ' },
                      { id: 'minimal', label: 'Tối giản' },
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

              {/* Recursive sub-module split controls (available at every level up to MAX_SPLIT_DEPTH) */}
              <div className="space-y-2 rounded-md border border-slate-200 bg-white p-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-700">
                    {(activeNode.subDirection ?? 'vertical') === 'horizontal' ? (
                      <Columns3 className="h-3.5 w-3.5 text-teal-600" />
                    ) : (
                      <Rows3 className="h-3.5 w-3.5 text-teal-600" />
                    )}
                    Chia nhỏ ô này
                  </span>

                  {hasChildren ? (
                    <button
                      type="button"
                      onClick={handleMergeChildren}
                      className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Merge className="h-3 w-3" /> Gộp lại
                    </button>
                  ) : canSplitFurther ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleSplit('vertical')}
                        className="inline-flex items-center gap-0.5 rounded bg-teal-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-teal-700"
                      >
                        <Rows3 className="h-3 w-3" /> Dọc
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSplit('horizontal')}
                        className="inline-flex items-center gap-0.5 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-slate-900"
                      >
                        <Columns3 className="h-3 w-3" /> Ngang
                      </button>
                    </div>
                  ) : (
                    <span className="text-[9.5px] text-slate-400">Đạt cấp tối đa</span>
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
                          className={`inline-flex items-center justify-center gap-1 rounded py-1 text-[10px] font-semibold ${
                            dir === 'vertical' ? 'bg-white text-teal-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Rows3 className="h-3 w-3" /> Xếp dọc
                        </button>
                        <button
                          type="button"
                          onClick={() => mutateActiveNode((n) => ({ ...n, subDirection: 'horizontal' }))}
                          className={`inline-flex items-center justify-center gap-1 rounded py-1 text-[10px] font-semibold ${
                            dir === 'horizontal' ? 'bg-white text-teal-800 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Columns3 className="h-3 w-3" /> Xếp ngang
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
                              Ô #{si + 1} ({Math.round((w / totalChildW) * 100)}%)
                            </button>
                          );
                        })}
                        {children.length < 4 && (
                          <button
                            type="button"
                            onClick={() => handleSplit(dir)}
                            className="inline-flex items-center gap-0.5 rounded border border-dashed border-teal-400 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 hover:bg-teal-50"
                          >
                            <Plus className="h-2.5 w-2.5" /> Thêm
                          </button>
                        )}
                      </div>
                      <p className="text-[9.5px] leading-snug text-slate-500">
                        Nhấp vào từng <strong>Ô #</strong> để thêm thành phần hoặc chia nhỏ tiếp ngang/dọc.
                      </p>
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
                                <EyeOff className="h-3 w-3" /> Ẩn tiêu đề các ô con
                              </>
                            ) : (
                              <>
                                <Eye className="h-3 w-3" /> Hiện tiêu đề các ô con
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
                  <div>
                    <label className="mb-1 block text-[10px] font-medium text-slate-500">
                      Thêm thành phần vào ô này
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
                        Chưa có thành phần nào. Nhấn các nút ở trên để thêm.
                      </p>
                    ) : (
                      activeNode.components.map((cmp, ci) => {
                        const label =
                          COMPONENT_CATALOG.find((c) => c.type === cmp.type)?.label ?? cmp.type;
                        return (
                          <div key={cmp.id} className="rounded-md border border-slate-200 bg-white p-2 shadow-2xs">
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

      {/* Confirmation dialog for 4 -> 3 layout switch */}
      {pendingLayout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-4 shadow-xl">
            <h4 className="text-sm font-bold text-slate-900">Xác nhận đổi từ 4 sang 3 cấu phần</h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Cấu phần <strong>"{pendingLayout.overflowTitle}"</strong> đang có{' '}
              <strong>{pendingLayout.overflowCount} thành phần</strong>. Khi chuyển sang bố cục 3
              cấu phần, hệ thống sẽ <strong>gộp</strong> các thành phần đó vào cấu phần thứ 3 để
              không làm mất dữ liệu.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingLayout(null)}
                className="rounded border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  onSwitchLayout(pendingLayout.layoutId);
                  setPendingLayout(null);
                }}
                className="rounded bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
              >
                Gộp & Đổi bố cục
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
