import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Copy, GripVertical, Plus, Trash2 } from 'lucide-react';
import type { BrandKit, Slide } from '../types/deck';
import { getLayoutDefinition } from '../core/layouts';

interface SlideItemProps {
  slide: Slide;
  index: number;
  isActive: boolean;
  canDelete: boolean;
  brandKit: BrandKit;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

function SortableSlideItem({
  slide,
  index,
  isActive,
  canDelete,
  brandKit,
  onSelect,
  onDuplicate,
  onDelete,
}: SlideItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: slide.id,
  });

  const layoutDef = getLayoutDefinition(slide.layoutId);

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.8 : 1,
      }}
      className={`group rounded-lg border p-2 transition-colors ${
        isActive
          ? 'border-teal-500 bg-teal-50/70 shadow-sm'
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
          <button
            type="button"
            {...attributes}
            {...listeners}
            title="Drag to reorder"
            className="cursor-grab text-slate-400 hover:text-slate-700 active:cursor-grabbing"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
          <span>Slide {index + 1}</span>
        </div>

        <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          <button
            type="button"
            onClick={onDuplicate}
            title="Duplicate"
            className="rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-800"
          >
            <Copy className="h-3 w-3" />
          </button>
          <button
            type="button"
            disabled={!canDelete}
            onClick={onDelete}
            title={canDelete ? 'Delete' : 'At least 1 slide required'}
            className="rounded p-1 text-slate-500 hover:bg-red-100 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      <button type="button" onClick={onSelect} className="block w-full text-left">
        {/* Mini 16:9 wireframe thumbnail */}
        <div
          className="relative aspect-video w-full overflow-hidden rounded border border-slate-200 bg-white"
          style={{ borderTop: `3px solid ${brandKit.colors.primary}` }}
        >
          <div className="px-2 pt-1.5">
            <div
              className="line-clamp-1 text-[8px] font-bold"
              style={{ color: brandKit.colors.primary }}
            >
              {slide.actionTitle || 'Slide title'}
            </div>
            {slide.layoutId === 'single' ? (
              (() => {
                const root = slide.modules[0];
                const subs = root?.subModules ?? [];
                const dir = root?.subDirection ?? 'horizontal';
                if (subs.length === 0) {
                  return (
                    <div
                      className="mt-1 h-8 rounded-[2px] border"
                      style={{
                        backgroundColor: brandKit.colors.surface,
                        borderColor: brandKit.colors.border,
                      }}
                    />
                  );
                }
                return (
                  <div
                    className={`mt-1 flex h-8 gap-0.5 ${
                      dir === 'horizontal' ? 'flex-row' : 'flex-col'
                    }`}
                  >
                    {subs.map((sm) => (
                      <div
                        key={sm.id}
                        className="min-h-0 min-w-0 rounded-[2px] border"
                        style={{
                          flexGrow: sm.weight && sm.weight > 0 ? sm.weight : 1,
                          flexBasis: 0,
                          backgroundColor: brandKit.colors.surface,
                          borderColor: brandKit.colors.border,
                        }}
                      />
                    ))}
                  </div>
                );
              })()
            ) : (
              <div className="mt-1 grid h-8 grid-cols-12 gap-1">
                {layoutDef.slots.map((_, i) => {
                  const colSpan =
                    slide.layoutId === 'two-columns'
                      ? 'col-span-6'
                      : slide.layoutId === 'three-columns'
                        ? 'col-span-4'
                        : slide.layoutId === 'grid-2x2'
                          ? 'col-span-6'
                          : slide.layoutId === 'hero-left-3'
                            ? i === 0
                              ? 'col-span-6 row-span-3'
                              : 'col-span-6'
                            : slide.layoutId === 'hero-left-2'
                              ? i === 0
                                ? 'col-span-6 row-span-2'
                                : 'col-span-6'
                              : slide.layoutId === 'hero-right-3'
                                ? i === 3
                                  ? 'col-span-6 row-span-3'
                                  : 'col-span-6'
                                : slide.layoutId === 'hero-right-2'
                                  ? i === 2
                                    ? 'col-span-6 row-span-2'
                                    : 'col-span-6'
                                  : slide.layoutId === 'hero-top-3'
                                    ? i === 0
                                      ? 'col-span-12'
                                      : 'col-span-4'
                                    : slide.layoutId === 'hero-top-2'
                                      ? i === 0
                                        ? 'col-span-12'
                                        : 'col-span-6'
                                      : slide.layoutId === 'hero-bottom-3'
                                        ? i === 3
                                          ? 'col-span-12'
                                          : 'col-span-4'
                                        : slide.layoutId === 'hero-bottom-2'
                                          ? i === 2
                                            ? 'col-span-12'
                                            : 'col-span-6'
                                          : 'col-span-3';
                  return (
                    <div
                      key={i}
                      className={`rounded-[2px] border ${colSpan}`}
                      style={{
                        backgroundColor: brandKit.colors.surface,
                        borderColor: brandKit.colors.border,
                      }}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
        <div className="mt-1 truncate text-[10px] text-slate-500">
          {slide.layoutId === 'single'
            ? (() => {
                const root = slide.modules[0];
                const subs = root?.subModules ?? [];
                if (subs.length === 0) return 'Single cell';
                return (root?.subDirection ?? 'vertical') === 'vertical'
                  ? `${subs.length} vertical`
                  : `${subs.length} horizontal`;
              })()
            : layoutDef.name}
        </div>
      </button>
    </div>
  );
}

interface SlideSidebarProps {
  slides: Slide[];
  activeSlideId: string;
  brandKit: BrandKit;
  onSelectSlide: (slideId: string) => void;
  onAddSlide: () => void;
  onDuplicateSlide: (slideId: string) => void;
  onDeleteSlide: (slideId: string) => void;
  onReorderSlides: (activeId: string, overId: string) => void;
}

export function SlideSidebar({
  slides,
  activeSlideId,
  brandKit,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onReorderSlides,
}: SlideSidebarProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorderSlides(String(active.id), String(over.id));
    }
  }

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-slate-200 bg-slate-50/90">
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Slides ({slides.length})
        </span>
        <button
          type="button"
          onClick={onAddSlide}
          className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-3 w-3" />
          Add
        </button>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={slides.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            {slides.map((slide, idx) => (
              <SortableSlideItem
                key={slide.id}
                slide={slide}
                index={idx}
                isActive={slide.id === activeSlideId}
                canDelete={slides.length > 1}
                brandKit={brandKit}
                onSelect={() => onSelectSlide(slide.id)}
                onDuplicate={() => onDuplicateSlide(slide.id)}
                onDelete={() => onDeleteSlide(slide.id)}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>
    </aside>
  );
}
