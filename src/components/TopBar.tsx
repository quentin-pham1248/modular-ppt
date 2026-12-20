import {
  Download,
  FileJson,
  LayoutGrid,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Upload,
} from 'lucide-react';
import { useRef } from 'react';
import type { BrandKit } from '../types/deck';

interface TopBarProps {
  deckTitle: string;
  brandKits: BrandKit[];
  activeBrandKitId: string;
  isExporting: boolean;
  showLeftPanel: boolean;
  showRightPanel: boolean;
  onToggleLeftPanel: () => void;
  onToggleRightPanel: () => void;
  onChangeDeckTitle: (title: string) => void;
  onChangeBrandKit: (brandKitId: string) => void;
  onOpenBrandKitModal: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onExportPptx: (scope: 'deck' | 'current-slide') => void;
}

export function TopBar({
  deckTitle,
  brandKits,
  activeBrandKitId,
  isExporting,
  showLeftPanel,
  showRightPanel,
  onToggleLeftPanel,
  onToggleRightPanel,
  onChangeDeckTitle,
  onChangeBrandKit,
  onOpenBrandKitModal,
  onExportJson,
  onImportJson,
  onExportPptx,
}: TopBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 shadow-xs">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleLeftPanel}
          title={showLeftPanel ? 'Ẩn danh sách slide' : 'Hiện danh sách slide'}
          aria-label={showLeftPanel ? 'Ẩn danh sách slide' : 'Hiện danh sách slide'}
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
            aria-label="Tên bộ báo cáo"
            className="w-60 max-w-[34vw] truncate rounded px-1.5 py-0.5 text-sm font-bold text-slate-900 outline-none hover:bg-slate-100 focus:bg-slate-100 focus:ring-2 focus:ring-teal-500/40"
          />
          <div className="px-1.5 text-[10px] text-slate-500">Modular Deck Studio • Chuẩn 16:9</div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Brand Kit switcher */}
        <div className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1">
          <Palette className="h-3.5 w-3.5 text-slate-500" />
          <select
            value={activeBrandKitId}
            onChange={(e) => onChangeBrandKit(e.target.value)}
            aria-label="Chọn Brand Kit"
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
            Tùy chỉnh
          </button>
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
          onClick={() => fileInputRef.current?.click()}
          title="Nhập tệp dự án JSON"
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Nhập JSON</span>
        </button>
        <button
          type="button"
          onClick={onExportJson}
          title="Sao lưu dự án ra tệp JSON"
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <FileJson className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Lưu JSON</span>
        </button>

        <div className="h-6 w-px bg-slate-200" />

        {/* PPTX Export */}
        <button
          type="button"
          disabled={isExporting}
          onClick={() => onExportPptx('current-slide')}
          title="Xuất slide hiện tại ra PowerPoint"
          className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-50"
        >
          Slide này
        </button>
        <button
          type="button"
          disabled={isExporting}
          onClick={() => onExportPptx('deck')}
          className="inline-flex items-center gap-1.5 rounded-md bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {isExporting ? 'Đang xuất...' : 'Xuất PowerPoint (.pptx)'}
        </button>
        <button
          type="button"
          onClick={onToggleRightPanel}
          title={showRightPanel ? 'Ẩn bảng thiết kế' : 'Hiện bảng thiết kế'}
          aria-label={showRightPanel ? 'Ẩn bảng thiết kế' : 'Hiện bảng thiết kế'}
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
