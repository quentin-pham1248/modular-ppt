import {
  Download,
  FileJson,
  History,
  LayoutGrid,
  LayoutTemplate,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Redo2,
  Undo2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { BrandKit } from '../types/deck';

export interface HistorySummaryItem {
  index: number;
  label: string;
  timestamp: string;
}

interface TopBarProps {
  deckTitle: string;
  brandKits: BrandKit[];
  activeBrandKitId: string;
  isExporting: boolean;
  showLeftPanel: boolean;
  showRightPanel: boolean;
  canUndo: boolean;
  canRedo: boolean;
  historyItems: HistorySummaryItem[];
  historyIndex: number;
  onUndo: () => void;
  onRedo: () => void;
  onRestoreHistory: (index: number) => void;
  onToggleLeftPanel: () => void;
  onToggleRightPanel: () => void;
  onChangeDeckTitle: (title: string) => void;
  onChangeBrandKit: (brandKitId: string) => void;
  onOpenBrandKitModal: () => void;
  onOpenTemplateModal: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onPreviewFullScreen: () => void;
  onExportPptx: (scope: 'deck' | 'current-slide') => void;
}

export function TopBar({
  deckTitle,
  brandKits,
  activeBrandKitId,
  isExporting,
  showLeftPanel,
  showRightPanel,
  canUndo,
  canRedo,
  historyItems,
  historyIndex,
  onUndo,
  onRedo,
  onRestoreHistory,
  onToggleLeftPanel,
  onToggleRightPanel,
  onChangeDeckTitle,
  onChangeBrandKit,
  onOpenBrandKitModal,
  onOpenTemplateModal,
  onExportJson,
  onImportJson,
  onPreviewFullScreen,
  onExportPptx,
}: TopBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (!showHistory) return;
    const handleOutside = (e: MouseEvent) => {
      if (historyRef.current && !historyRef.current.contains(e.target as Node)) {
        setShowHistory(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [showHistory]);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 shadow-xs">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleLeftPanel}
          title={showLeftPanel ? 'Hide slides' : 'Show slides'}
          aria-label={showLeftPanel ? 'Hide slides' : 'Show slides'}
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors ${
            showLeftPanel
              ? 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              : 'border-teal-500 bg-teal-50 text-teal-700'
          }`}
        >
          {showLeftPanel ? (
            <PanelLeftClose className="h-4 w-4" />
          ) : (
            <PanelLeftOpen className="h-4 w-4" />
          )}
        </button>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-teal-400">
          <LayoutGrid className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <input
            type="text"
            value={deckTitle}
            onChange={(e) => onChangeDeckTitle(e.target.value)}
            aria-label="Deck title"
            className="w-60 max-w-[34vw] truncate rounded px-1.5 py-0.5 text-sm font-bold text-slate-900 outline-none hover:bg-slate-100 focus:bg-slate-100 focus:ring-2 focus:ring-teal-500/40"
          />
          <div className="px-1.5 text-[10px] text-slate-500">Modular Deck Studio • 16:9</div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Brand Kit switcher */}
        <div className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1">
          <Palette className="h-3.5 w-3.5 text-slate-500" />
          <select
            value={activeBrandKitId}
            onChange={(e) => onChangeBrandKit(e.target.value)}
            aria-label="Select brand kit"
            className="bg-transparent text-xs font-medium text-slate-700 outline-none"
          >
            {brandKits.map((bk) => (
              <option key={bk.id} value={bk.id}>
                {bk.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onOpenBrandKitModal}
            className="rounded px-1.5 py-0.5 text-[11px] font-semibold text-teal-700 hover:bg-teal-50"
          >
            Edit
          </button>
        </div>

        <div className="h-6 w-px bg-slate-200" />

        {/* Undo / Redo & History snapshots */}
        <div ref={historyRef} className="relative flex items-center gap-1">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
            aria-label="Redo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            title="Version history"
            aria-label="Version history"
            className={`inline-flex h-8 items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors ${
              showHistory
                ? 'border-teal-500 bg-teal-50 text-teal-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden 2xl:inline">History</span>
          </button>

          {showHistory && (
            <div className="absolute right-0 top-10 z-50 w-72 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3 py-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Version History ({historyItems.length})
                </span>
                <span className="text-[10px] text-slate-400">Click to restore</span>
              </div>
              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                {[...historyItems].reverse().map((item) => {
                  const isCurrent = item.index === historyIndex;
                  const isFuture = item.index > historyIndex;
                  return (
                    <button
                      key={`${item.index}-${item.timestamp}`}
                      type="button"
                      onClick={() => {
                        onRestoreHistory(item.index);
                        setShowHistory(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors ${
                        isCurrent
                          ? 'bg-teal-50 font-semibold text-teal-900'
                          : isFuture
                            ? 'text-slate-400 hover:bg-slate-50'
                            : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="min-w-0 truncate">{item.label}</span>
                      <span className="flex shrink-0 items-center gap-1.5 text-[10px]">
                        {isCurrent && (
                          <span className="rounded bg-teal-600 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                            Current
                          </span>
                        )}
                        <span className="text-slate-400">{item.timestamp}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="h-6 w-px bg-slate-200" />

        {/* JSON backup / restore */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportJson(file);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={onOpenTemplateModal}
          title="Slide templates"
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <LayoutTemplate className="h-3.5 w-3.5 text-teal-600" />
          <span className="hidden xl:inline">Templates</span>
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Import JSON"
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Import</span>
        </button>
        <button
          type="button"
          onClick={onExportJson}
          title="Save JSON backup"
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <FileJson className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Save</span>
        </button>

        <div className="h-6 w-px bg-slate-200" />

        {/* Full-screen presentation preview & PPTX Export */}
        <button
          type="button"
          onClick={onPreviewFullScreen}
          title="Full-screen preview (slideshow)"
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Play className="h-3.5 w-3.5 text-teal-600" />
          <span className="hidden lg:inline">Preview</span>
        </button>
        <button
          type="button"
          disabled={isExporting}
          onClick={() => onExportPptx('current-slide')}
          title="Export current slide to PowerPoint"
          className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-50"
        >
          This Slide
        </button>
        <button
          type="button"
          disabled={isExporting}
          onClick={() => onExportPptx('deck')}
          className="inline-flex items-center gap-1.5 rounded-md bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {isExporting ? 'Exporting...' : 'Export PPTX'}
        </button>
        <button
          type="button"
          onClick={onToggleRightPanel}
          title={showRightPanel ? 'Hide inspector' : 'Show inspector'}
          aria-label={showRightPanel ? 'Hide inspector' : 'Show inspector'}
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors ${
            showRightPanel
              ? 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              : 'border-teal-500 bg-teal-50 text-teal-700'
          }`}
        >
          {showRightPanel ? (
            <PanelRightClose className="h-4 w-4" />
          ) : (
            <PanelRightOpen className="h-4 w-4" />
          )}
        </button>
      </div>
    </header>
  );
}
