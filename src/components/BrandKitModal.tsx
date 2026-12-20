import { Copy, Plus, Trash2, Upload, X } from 'lucide-react';
import { useState } from 'react';
import type { BrandColors, BrandKit, SafeFontFamily } from '../types/deck';
import { SAFE_FONTS } from '../core/defaults';
import { createId } from '../core/layoutSwitch';

interface BrandKitModalProps {
  brandKits: BrandKit[];
  activeBrandKitId: string;
  onClose: () => void;
  onSaveBrandKits: (nextKits: BrandKit[], nextActiveId: string) => void;
  onError: (msg: string) => void;
}

const COLOR_FIELDS: { key: keyof BrandColors; label: string }[] = [
  { key: 'primary', label: 'Màu chính' },
  { key: 'secondary', label: 'Màu phụ' },
  { key: 'accent', label: 'Màu nhấn' },
  { key: 'background', label: 'Nền slide' },
  { key: 'surface', label: 'Nền thẻ nhẹ' },
  { key: 'border', label: 'Đường viền' },
  { key: 'text', label: 'Chữ chính' },
  { key: 'mutedText', label: 'Chữ phụ / nguồn' },
];

export function BrandKitModal({
  brandKits,
  activeBrandKitId,
  onClose,
  onSaveBrandKits,
  onError,
}: BrandKitModalProps) {
  const [drafts, setDrafts] = useState<BrandKit[]>(() => structuredClone(brandKits));
  const [selectedId, setSelectedId] = useState<string>(activeBrandKitId);

  const current = drafts.find((b) => b.id === selectedId) ?? drafts[0];

  function updateCurrent(patch: Partial<BrandKit>) {
    setDrafts((prev) =>
      prev.map((b) => (b.id === current.id ? { ...b, ...patch } : b))
    );
  }

  function handleDuplicate() {
    const copy: BrandKit = {
      ...structuredClone(current),
      id: createId('bk'),
      name: `${current.name} (Bản sao)`,
    };
    setDrafts((prev) => [...prev, copy]);
    setSelectedId(copy.id);
  }

  function handleCreate() {
    const created: BrandKit = {
      id: createId('bk'),
      name: 'Brand Kit mới',
      colors: { ...current.colors },
      fonts: { ...current.fonts },
      logoDataUrl: null,
      footer: { ...current.footer },
    };
    setDrafts((prev) => [...prev, created]);
    setSelectedId(created.id);
  }

  function handleDelete() {
    if (drafts.length <= 1) return;
    const next = drafts.filter((b) => b.id !== current.id);
    setDrafts(next);
    setSelectedId(next[0].id);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Quản lý Brand Kit doanh nghiệp</h2>
            <p className="text-[11px] text-slate-500">
              Cấu hình màu sắc, font chữ tiếng Việt an toàn, logo và chân trang mặc định.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Brand kit list */}
          <div className="flex w-52 shrink-0 flex-col border-r border-slate-200 bg-slate-50 p-3">
            <div className="flex-1 space-y-1.5 overflow-y-auto">
              {drafts.map((bk) => (
                <button
                  key={bk.id}
                  type="button"
                  onClick={() => setSelectedId(bk.id)}
                  className={`flex w-full items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs transition-colors ${
                    bk.id === current.id
                      ? 'border-teal-500 bg-white font-semibold text-slate-900 shadow-2xs'
                      : 'border-transparent text-slate-600 hover:bg-slate-200/50'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300"
                    style={{ backgroundColor: bk.colors.primary }}
                  />
                  <span className="truncate">{bk.name}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-1.5 border-t border-slate-200 pt-2.5">
              <button
                type="button"
                onClick={handleCreate}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded bg-slate-900 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-3 w-3" /> Tạo mới
              </button>
              <button
                type="button"
                onClick={handleDuplicate}
                title="Nhân bản Brand Kit"
                className="rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={drafts.length <= 1}
                onClick={handleDelete}
                title="Xóa Brand Kit"
                className="rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Editor body */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tên Brand Kit</label>
              <input
                type="text"
                value={current.name}
                onChange={(e) => updateCurrent({ name: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold text-slate-700">Bảng màu</h3>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {COLOR_FIELDS.map(({ key, label }) => (
                  <label key={key} className="space-y-1 text-[11px] text-slate-600">
                    <span>{label}</span>
                    <div className="flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-1.5 py-1">
                      <input
                        type="color"
                        value={current.colors[key]}
                        onChange={(e) =>
                          updateCurrent({
                            colors: { ...current.colors, [key]: e.target.value.toUpperCase() },
                          })
                        }
                        className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="font-mono text-[10px] text-slate-700">
                        {current.colors[key]}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Font tiêu đề</label>
                <select
                  value={current.fonts.heading}
                  onChange={(e) =>
                    updateCurrent({
                      fonts: { ...current.fonts, heading: e.target.value as SafeFontFamily },
                    })
                  }
                  className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                >
                  {SAFE_FONTS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label} — {f.note}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Font nội dung</label>
                <select
                  value={current.fonts.body}
                  onChange={(e) =>
                    updateCurrent({
                      fonts: { ...current.fonts, body: e.target.value as SafeFontFamily },
                    })
                  }
                  className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                >
                  {SAFE_FONTS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label} — {f.note}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Logo góc trên phải</label>
              <div className="flex items-center gap-3">
                {current.logoDataUrl ? (
                  <img
                    src={current.logoDataUrl}
                    alt="Logo"
                    className="h-10 max-w-28 rounded border border-slate-200 bg-slate-50 object-contain p-1"
                  />
                ) : (
                  <div className="flex h-10 w-28 items-center justify-center rounded border border-dashed border-slate-300 text-[10px] text-slate-400">
                    Chưa có logo
                  </div>
                )}
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" />
                  Tải logo (≤ 500KB)
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      if (file.size > 500 * 1024) {
                        onError('Logo vượt quá 500KB. Vui lòng chọn tệp gọn nhẹ hơn.');
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          updateCurrent({ logoDataUrl: reader.result });
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                {current.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateCurrent({ logoDataUrl: null })}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Gỡ logo
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tên công ty / phòng ban (Footer)
                </label>
                <input
                  type="text"
                  value={current.footer.companyName}
                  onChange={(e) =>
                    updateCurrent({
                      footer: { ...current.footer, companyName: e.target.value },
                    })
                  }
                  className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nhãn bảo mật (Footer)
                </label>
                <input
                  type="text"
                  value={current.footer.confidentialLabel}
                  placeholder="Nội bộ / Bảo mật"
                  onChange={(e) =>
                    updateCurrent({
                      footer: { ...current.footer, confidentialLabel: e.target.value },
                    })
                  }
                  className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={current.footer.showPageNumber}
                onChange={(e) =>
                  updateCurrent({
                    footer: { ...current.footer, showPageNumber: e.target.checked },
                  })
                }
              />
              Hiển thị số trang ở chân trang (ví dụ: 1 / 3)
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveBrandKits(drafts, current.id);
              onClose();
            }}
            className="rounded-md bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
          >
            Lưu & Áp dụng Brand Kit
          </button>
        </div>
      </div>
    </div>
  );
}
