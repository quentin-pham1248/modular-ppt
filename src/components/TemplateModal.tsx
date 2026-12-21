import { BookmarkPlus, LayoutTemplate, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { Slide } from '../types/deck';
import type { SlideTemplate } from '../core/templates';

interface TemplateModalProps {
  currentSlide: Slide;
  templates: SlideTemplate[];
  onSaveTemplate: (name: string) => void;
  onUseTemplate: (template: SlideTemplate) => void;
  onDeleteTemplate: (templateId: string) => void;
  onClose: () => void;
}

export function TemplateModal({
  currentSlide,
  templates,
  onSaveTemplate,
  onUseTemplate,
  onDeleteTemplate,
  onClose,
}: TemplateModalProps) {
  const [name, setName] = useState(
    currentSlide.actionTitle?.trim() || 'Custom slide template'
  );

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSaveTemplate(trimmed);
    setName('');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <LayoutTemplate className="h-4.5 w-4.5 text-teal-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Slide Templates</h2>
              <p className="text-[11px] text-slate-500">
                Save the current slide as a reusable template or insert a saved layout.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close templates"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Save current slide */}
        <form
          onSubmit={handleSave}
          className="border-b border-slate-100 bg-slate-50/70 px-5 py-3.5"
        >
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Save current slide as template
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Template name (e.g. Executive KPI Summary)"
              className="flex-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30"
            />
            <button
              type="submit"
              disabled={!name.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Save Template
            </button>
          </div>
        </form>

        {/* Saved templates list */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Saved Templates ({templates.length})
            </span>
          </div>

          {templates.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 py-10 text-center">
              <LayoutTemplate className="mb-2 h-7 w-7 text-slate-300" />
              <p className="text-xs font-medium text-slate-500">No saved templates yet</p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Enter a name above and click “Save Template” to reuse this slide anytime.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {templates.map((tpl) => {
                const modCount = tpl.slide.modules.length;
                const cellCount = tpl.slide.modules.reduce(
                  (sum, m) => sum + (m.subModules?.length ?? 0),
                  0
                );
                const savedDate = new Date(tpl.createdAt).toLocaleString('vi-VN', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={tpl.id}
                    className="flex flex-col justify-between gap-2.5 rounded-lg border border-slate-200 bg-white p-3 transition-colors hover:border-teal-300"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-slate-800">{tpl.name}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                          {tpl.slide.layoutId}
                        </span>
                        <span>
                          {cellCount > 0
                            ? `${cellCount} cell${cellCount > 1 ? 's' : ''}`
                            : `${modCount} module${modCount > 1 ? 's' : ''}`}
                        </span>
                        <span>· {savedDate}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onUseTemplate(tpl)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100"
                      >
                        <Plus className="h-3 w-3" />
                        Use Template
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTemplate(tpl.id)}
                        title="Delete template"
                        aria-label={`Delete template ${tpl.name}`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
