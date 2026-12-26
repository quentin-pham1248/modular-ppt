import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, useSortable, rectSortingStrategy } from '@dnd-kit/sortable';
import { GripVertical } from 'lucide-react';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { parseRichText } from '../core/richText';
import type { BrandKit, Module, Slide } from '../types/deck';
import {
  BODY_LEFT,
  BODY_TOP,
  BODY_WIDTH,
  getLayoutDefinition,
  rectToPercentStyle,
  resolveSlideSlots,
  SLIDE_HEIGHT_IN,
  SLIDE_WIDTH_IN,
} from '../core/layouts';
import type { RectInches } from '../core/layouts';
import { checkModuleDensity } from '../core/densityCheck';
import { ModuleBlockView } from './ModuleBlockView';

/** Logical 16:9 canvas dimensions (1 inch = 72 px on 13.333 × 7.5 in) */
const CANVAS_W = 960;
const CANVAS_H = 540;

interface SortableModuleSlotProps {
  module: Module;
  rect: RectInches;
  brandKit: BrandKit;
  isSelected: boolean;
  selectedSubModuleId: string | null;
  multiSelection?: { kind: 'component' | 'cell' | 'module'; ids: string[] } | null;
  scale: number;
  onSelect: (additive?: boolean) => void;
  onSelectSubModule: (subModuleId: string, additive?: boolean) => void;
  onSelectComponent?: (subModuleId: string | null, componentId: string, additive?: boolean) => void;
  onReorderSubModules: (moduleId: string, parentId: string, activeId: string, overId: string) => void;
}

function SortableModuleSlot({
  module,
  rect,
  brandKit,
  isSelected,
  selectedSubModuleId,
  multiSelection,
  scale,
  onSelect,
  onSelectSubModule,
  onSelectComponent,
  onReorderSubModules,
}: SortableModuleSlotProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: module.id,
  });

  const posStyle = rectToPercentStyle(rect);
  const warning = checkModuleDensity(module, rect);

  const safeScale = scale || 1;
  const scaledTransform = transform
    ? `translate3d(${transform.x / safeScale}px, ${transform.y / safeScale}px, 0)`
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={{
        position: 'absolute',
        ...posStyle,
        transform: scaledTransform,
        transition,
        zIndex: isDragging ? 30 : isSelected ? 15 : 5,
        opacity: isDragging ? 0.85 : 1,
      }}
      className="group"
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        title="Drag to swap modules"
        className="absolute -top-2.5 left-2 z-20 flex h-5 items-center gap-0.5 rounded border border-slate-300 bg-white px-1 text-[9px] text-slate-500 opacity-0 shadow-sm transition-opacity hover:text-slate-900 group-hover:opacity-100"
      >
        <GripVertical className="h-3 w-3" />
        <span>Drag</span>
      </button>

      <ModuleBlockView
        module={module}
        brandKit={brandKit}
        isSelected={isSelected}
        selectedSubModuleId={selectedSubModuleId}
        multiSelection={multiSelection}
        scale={scale}
        warning={warning}
        onSelect={onSelect}
        onSelectSubModule={onSelectSubModule}
        onSelectComponent={onSelectComponent}
        onReorderSubModules={(parentId, activeId, overId) =>
          onReorderSubModules(module.id, parentId, activeId, overId)
        }
      />
    </div>
  );
}

interface SlideCanvasProps {
  slide: Slide;
  pageNumber: number;
  totalPages: number;
  brandKit: BrandKit;
  selectedModuleId: string | null;
  selectedSubModuleId: string | null;
  multiSelection?: { kind: 'component' | 'cell' | 'module'; ids: string[] } | null;
  onSelectModule: (moduleId: string | null, additive?: boolean) => void;
  onSelectSubModule: (subModuleId: string | null, additive?: boolean) => void;
  onSelectComponent?: (
    moduleId: string,
    subModuleId: string | null,
    componentId: string,
    additive?: boolean
  ) => void;
  onReorderModules: (activeId: string, overId: string) => void;
  onReorderSubModules: (moduleId: string, parentId: string, activeId: string, overId: string) => void;
}

export function SlideCanvas({
  slide,
  pageNumber,
  totalPages,
  brandKit,
  selectedModuleId,
  selectedSubModuleId,
  multiSelection,
  onSelectModule,
  onSelectSubModule,
  onSelectComponent,
  onReorderModules,
  onReorderSubModules,
}: SlideCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const padX = 32;
      const padY = 32;
      const availW = Math.max(240, el.clientWidth - padX);
      const availH = Math.max(160, el.clientHeight - padY);
      const next = Math.min(availW / CANVAS_W, availH / CANVAS_H, 2.2);
      setScale(Math.round(next * 1000) / 1000);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const layoutDef = getLayoutDefinition(slide.layoutId);
  const resolvedSlots = resolveSlideSlots(slide.layoutId, slide.moduleWeights);
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorderModules(String(active.id), String(over.id));
    }
  }

  const footerRightParts = [
    brandKit.footer.companyName && slide.source.trim() ? brandKit.footer.companyName : '',
    brandKit.footer.confidentialLabel.trim(),
    brandKit.footer.showPageNumber ? `${pageNumber} / ${totalPages}` : '',
  ].filter(Boolean);

  return (
    <div ref={containerRef} className="flex h-full w-full items-center justify-center overflow-hidden p-4">
      <div
        className="relative shrink-0 overflow-hidden rounded-lg shadow-xl ring-1 ring-slate-300/70"
        style={{
          width: `${CANVAS_W * scale}px`,
          height: `${CANVAS_H * scale}px`,
        }}
      >
        <div
          style={{
            width: `${CANVAS_W}px`,
            height: `${CANVAS_H}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            backgroundColor: brandKit.colors.background,
            fontFamily: brandKit.fonts.body,
          }}
          className="relative"
          onClick={(e) => {
            if (e.target === e.currentTarget) onSelectModule(null);
          }}
        >
          {/* Top accent bar */}
          <div
            className="absolute inset-x-0 top-0"
            style={{
              height: `${(0.08 / SLIDE_HEIGHT_IN) * 100}%`,
              backgroundColor: brandKit.colors.primary,
            }}
          />

          {/* Optional logo */}
          {brandKit.logoDataUrl && (
            <img
              src={brandKit.logoDataUrl}
              alt="Company logo"
              className="absolute object-contain"
              style={{
                left: `${((SLIDE_WIDTH_IN - 1.55) / SLIDE_WIDTH_IN) * 100}%`,
                top: `${(0.25 / SLIDE_HEIGHT_IN) * 100}%`,
                width: `${(1.05 / SLIDE_WIDTH_IN) * 100}%`,
                height: `${(0.42 / SLIDE_HEIGHT_IN) * 100}%`,
              }}
            />
          )}

          {/* Header: Kicker, Action Title, Subtitle */}
          <div
            className="absolute"
            style={{
              left: `${(BODY_LEFT / SLIDE_WIDTH_IN) * 100}%`,
              top: `${(0.22 / SLIDE_HEIGHT_IN) * 100}%`,
              width: `${((BODY_WIDTH - (brandKit.logoDataUrl ? 1.4 : 0)) / SLIDE_WIDTH_IN) * 100}%`,
            }}
            onClick={() => onSelectModule(null)}
          >
            {slide.kicker.trim() && (
              <div
                className="text-[9.5px] font-bold uppercase tracking-wider"
                style={{ color: brandKit.colors.accent, fontFamily: brandKit.fonts.heading }}
              >
                {slide.kicker}
              </div>
            )}
            <h2
              className="mt-0.5 line-clamp-2 text-[20px] font-bold leading-[1.18]"
              style={{ color: brandKit.colors.primary, fontFamily: brandKit.fonts.heading }}
            >
              {slide.actionTitle || 'Enter slide action title'}
            </h2>
            {slide.subtitle.trim() && (
              <p className="mt-0.5 truncate text-[11px]" style={{ color: brandKit.colors.mutedText }}>
                {parseRichText(slide.subtitle).map((seg, idx) => {
                  let node: ReactNode = seg.text;
                  if (seg.italic) node = <em className="italic">{node}</em>;
                  if (seg.bold) node = <strong className="font-bold">{node}</strong>;
                  if (seg.highlight) {
                    node = (
                      <mark className="rounded-xs bg-amber-200/85 px-0.5 text-inherit">
                        {node}
                      </mark>
                    );
                  }
                  return <Fragment key={idx}>{node}</Fragment>;
                })}
              </p>
            )}
          </div>

          {/* Header divider */}
          <div
            className="absolute"
            style={{
              left: `${(BODY_LEFT / SLIDE_WIDTH_IN) * 100}%`,
              top: `${(1.42 / SLIDE_HEIGHT_IN) * 100}%`,
              width: `${(BODY_WIDTH / SLIDE_WIDTH_IN) * 100}%`,
              height: '1px',
              backgroundColor: brandKit.colors.border,
            }}
          />

          {/* Timeline connector & step badges */}
          {layoutDef.isTimeline && (
            <>
              <div
                className="absolute"
                style={{
                  left: `${((BODY_LEFT + 0.2) / SLIDE_WIDTH_IN) * 100}%`,
                  top: `${((BODY_TOP + 0.19) / SLIDE_HEIGHT_IN) * 100}%`,
                  width: `${((BODY_WIDTH - 0.4) / SLIDE_WIDTH_IN) * 100}%`,
                  height: '2px',
                  backgroundColor: brandKit.colors.border,
                }}
              />
              {resolvedSlots.map((slot, idx) => (
                <div
                  key={idx}
                  className="absolute flex items-center justify-center rounded-full text-[11px] font-bold text-white shadow-sm"
                  style={{
                    left: `${((slot.x + 0.1) / SLIDE_WIDTH_IN) * 100}%`,
                    top: `${((BODY_TOP + 0.02) / SLIDE_HEIGHT_IN) * 100}%`,
                    width: `${(0.36 / SLIDE_WIDTH_IN) * 100}%`,
                    height: `${(0.36 / SLIDE_HEIGHT_IN) * 100}%`,
                    backgroundColor: idx % 2 === 0 ? brandKit.colors.primary : brandKit.colors.accent,
                    fontFamily: brandKit.fonts.heading,
                  }}
                >
                  {idx + 1}
                </div>
              ))}
            </>
          )}

          {/* Modular slots */}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext
              items={slide.modules.slice(0, resolvedSlots.length).map((m) => m.id)}
              strategy={rectSortingStrategy}
            >
              {resolvedSlots.map((rect, idx) => {
                const mod = slide.modules[idx];
                if (!mod) return null;
                return (
                  <SortableModuleSlot
                    key={mod.id}
                    module={mod}
                    rect={rect}
                    brandKit={brandKit}
                    isSelected={selectedModuleId === mod.id}
                    selectedSubModuleId={selectedSubModuleId}
                    multiSelection={multiSelection}
                    scale={scale}
                    onSelect={(additive) => {
                      onSelectModule(mod.id, additive);
                      if (!additive) onSelectSubModule(null, false);
                    }}
                    onSelectSubModule={(subId, additive) => {
                      if (!additive) onSelectModule(mod.id, false);
                      onSelectSubModule(subId, additive);
                    }}
                    onSelectComponent={
                      onSelectComponent
                        ? (subId, cmpId, additive) => onSelectComponent(mod.id, subId, cmpId, additive)
                        : undefined
                    }
                    onReorderSubModules={onReorderSubModules}
                  />
                );
              })}
            </SortableContext>
          </DndContext>

          {/* Footer rule */}
          <div
            className="absolute"
            style={{
              left: `${(BODY_LEFT / SLIDE_WIDTH_IN) * 100}%`,
              top: `${((SLIDE_HEIGHT_IN - 0.56) / SLIDE_HEIGHT_IN) * 100}%`,
              width: `${(BODY_WIDTH / SLIDE_WIDTH_IN) * 100}%`,
              height: '1px',
              backgroundColor: brandKit.colors.border,
            }}
          />

          {/* Footer text */}
          <div
            className="absolute flex items-center justify-between text-[9px]"
            style={{
              left: `${(BODY_LEFT / SLIDE_WIDTH_IN) * 100}%`,
              top: `${((SLIDE_HEIGHT_IN - 0.48) / SLIDE_HEIGHT_IN) * 100}%`,
              width: `${(BODY_WIDTH / SLIDE_WIDTH_IN) * 100}%`,
              height: `${(0.32 / SLIDE_HEIGHT_IN) * 100}%`,
              color: brandKit.colors.mutedText,
            }}
          >
            <span className="truncate pr-4">
              {slide.source.trim() ? `Source: ${slide.source.trim()}` : brandKit.footer.companyName}
            </span>
            <span className="shrink-0">{footerRightParts.join('  |  ')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
