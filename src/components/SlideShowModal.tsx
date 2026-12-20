import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { useEffect } from 'react';
import type { BrandKit, Slide } from '../types/deck';
import { SlideCanvas } from './SlideCanvas';

interface SlideShowModalProps {
  slides: Slide[];
  currentIndex: number;
  brandKit: BrandKit;
  isExporting: boolean;
  onChangeIndex: (nextIndex: number) => void;
  onExportPptx: () => void;
  onClose: () => void;
}

export function SlideShowModal({
  slides,
  currentIndex,
  brandKit,
  isExporting,
  onChangeIndex,
  onExportPptx,
  onClose,
}: SlideShowModalProps) {
  const safeIndex = Math.max(0, Math.min(slides.length - 1, currentIndex));
  const slide = slides[safeIndex];
  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < slides.length - 1;

  useEffect(() => {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {
        // Ignore if browser blocks fullscreen without user gesture
      });
    }
    return () => {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        if (hasNext) onChangeIndex(safeIndex + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        if (hasPrev) onChangeIndex(safeIndex - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasNext, hasPrev, onChangeIndex, onClose, safeIndex]);

  if (!slide) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white">
      {/* Main 16:9 stage */}
      <div
        className="flex min-h-0 flex-1 items-center justify-center p-2 sm:p-6"
        onClick={(e) => {
          if (e.target === e.currentTarget && hasNext) {
            onChangeIndex(safeIndex + 1);
          }
        }}
      >
        <div className="pointer-events-none flex h-full w-full items-center justify-center">
          <SlideCanvas
            slide={slide}
            pageNumber={safeIndex + 1}
            totalPages={slides.length}
            brandKit={brandKit}
            selectedModuleId={null}
            selectedSubModuleId={null}
            onSelectModule={() => {}}
            onSelectSubModule={() => {}}
            onReorderModules={() => {}}
            onReorderSubModules={() => {}}
          />
        </div>
      </div>

      {/* Floating bottom presentation controls */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 flex justify-center px-4">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-slate-900/85 px-3 py-1.5 shadow-2xl backdrop-blur-md">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => onChangeIndex(safeIndex - 1)}
            title="Previous slide (←)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-200 transition-colors hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <span className="min-w-12 text-center text-xs font-semibold tabular-nums text-slate-100">
            {safeIndex + 1} / {slides.length}
          </span>

          <button
            type="button"
            disabled={!hasNext}
            onClick={() => onChangeIndex(safeIndex + 1)}
            title="Next slide (→ / Space)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-200 transition-colors hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="mx-1 h-5 w-px bg-white/15" />

          <button
            type="button"
            disabled={isExporting}
            onClick={onExportPptx}
            className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {isExporting ? 'Exporting...' : 'Export PPTX'}
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Exit preview (Esc)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
