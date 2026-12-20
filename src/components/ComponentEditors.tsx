import { AlignCenter, AlignLeft, AlignRight, Plus, Trash2, Upload } from 'lucide-react';
import type {
  BadgesComponent,
  BadgeTone,
  BigIconComponent,
  CalloutComponent,
  ChartComponent,
  DividerComponent,
  IconLabelComponent,
  ImageComponent,
  KpiComponent,
  MiniStepsComponent,
  ProgressBarComponent,
  SemanticTone,
  SlideComponent,
  SplitDirection,
  TableComponent,
  TextAlign,
  TextComponent,
} from '../types/deck';
import { BUSINESS_ICONS } from '../core/icons';

interface ComponentEditorProps {
  component: SlideComponent;
  onChange: (updated: SlideComponent) => void;
  onError?: (msg: string) => void;
}

const inputCls =
  'w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30';

export function ComponentEditor({ component, onChange, onError }: ComponentEditorProps) {
  switch (component.type) {
    case 'text': {
      const t = component as TextComponent;
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <select
              value={t.mode}
              onChange={(e) => onChange({ ...t, mode: e.target.value as TextComponent['mode'] })}
              className={inputCls}
            >
              <option value="bullets">Danh sách gạch đầu dòng</option>
              <option value="paragraph">Đoạn văn ngắn</option>
            </select>
            <select
              value={t.fontSize ?? 'md'}
              onChange={(e) => onChange({ ...t, fontSize: e.target.value as TextComponent['fontSize'] })}
              className="w-24 rounded border border-slate-200 bg-white px-1.5 py-1 text-xs outline-none focus:border-teal-500"
            >
              <option value="sm">Nhỏ</option>
              <option value="md">Vừa</option>
              <option value="lg">Lớn</option>
            </select>
          </div>

          {t.mode === 'paragraph' ? (
            <textarea
              rows={3}
              value={t.content}
              placeholder="Nhập nội dung đoạn văn..."
              onChange={(e) => onChange({ ...t, content: e.target.value })}
              className={inputCls}
            />
          ) : (
            <div className="space-y-1.5">
              {t.bullets.map((b, i) => (
                <div key={i} className="flex items-center gap-1">
                  <input
                    type="text"
                    value={b}
                    placeholder={`Ý thứ ${i + 1}`}
                    onChange={(e) => {
                      const next = [...t.bullets];
                      next[i] = e.target.value;
                      onChange({ ...t, bullets: next });
                    }}
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = t.bullets.filter((_, idx) => idx !== i);
                      onChange({ ...t, bullets: next.length > 0 ? next : [''] });
                    }}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => onChange({ ...t, bullets: [...t.bullets, ''] })}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
              >
                <Plus className="h-3 w-3" /> Thêm gạch đầu dòng
              </button>
            </div>
          )}
        </div>
      );
    }

    case 'kpi': {
      const k = component as KpiComponent;
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            <div className="col-span-2">
              <label className="mb-0.5 block text-[10px] font-medium text-slate-500">Chỉ số</label>
              <input
                type="text"
                value={k.value}
                onChange={(e) => onChange({ ...k, value: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-0.5 block text-[10px] font-medium text-slate-500">Đơn vị</label>
              <input
                type="text"
                value={k.unit ?? ''}
                placeholder="%, tỷ..."
                onChange={(e) => onChange({ ...k, unit: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-slate-500">Nhãn mô tả</label>
            <input
              type="text"
              value={k.label}
              onChange={(e) => onChange({ ...k, label: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <select
              value={k.trend ?? 'neutral'}
              onChange={(e) => onChange({ ...k, trend: e.target.value as KpiComponent['trend'] })}
              className={inputCls}
            >
              <option value="up">▲ Tăng</option>
              <option value="down">▼ Giảm</option>
              <option value="neutral">• Ổn định</option>
            </select>
            <input
              type="text"
              value={k.trendText ?? ''}
              placeholder="Ví dụ: +12% YoY"
              onChange={(e) => onChange({ ...k, trendText: e.target.value })}
              className={`col-span-2 ${inputCls}`}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium text-slate-500">Căn lề thẻ KPI</span>
            <div className="inline-flex rounded border border-slate-200 bg-slate-50 p-0.5">
              {(
                [
                  { id: 'left', label: 'Trái', Icon: AlignLeft },
                  { id: 'center', label: 'Giữa', Icon: AlignCenter },
                  { id: 'right', label: 'Phải', Icon: AlignRight },
                ] as { id: TextAlign; label: string; Icon: typeof AlignLeft }[]
              ).map(({ id, label, Icon }) => {
                const active = (k.align ?? 'left') === id;
                return (
                  <button
                    key={id}
                    type="button"
                    title={`Căn ${label.toLowerCase()}`}
                    onClick={() => onChange({ ...k, align: id })}
                    className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                      active
                        ? 'bg-white text-teal-800 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    case 'chart': {
      const c = component as ChartComponent;
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={c.chartType}
              onChange={(e) => onChange({ ...c, chartType: e.target.value as ChartComponent['chartType'] })}
              className={inputCls}
            >
              <option value="bar">Biểu đồ cột đứng</option>
              <option value="hbar">Biểu đồ cột ngang</option>
              <option value="line">Biểu đồ đường</option>
              <option value="pie">Biểu đồ tròn</option>
              <option value="donut">Biểu đồ vòng (Donut)</option>
            </select>
            <input
              type="text"
              value={c.title ?? ''}
              placeholder="Tiêu đề biểu đồ"
              onChange={(e) => onChange({ ...c, title: e.target.value })}
              className={inputCls}
            />
          </div>
          {c.chartType === 'donut' && (
            <input
              type="text"
              value={c.centerText ?? ''}
              placeholder="Chữ giữa vòng tròn (ví dụ: 142,8 tỷ)"
              onChange={(e) => onChange({ ...c, centerText: e.target.value })}
              className={inputCls}
            />
          )}

          <div className="flex items-center gap-3 text-[11px] text-slate-600">
            <label className="inline-flex items-center gap-1">
              <input
                type="checkbox"
                checked={c.showLegend}
                onChange={(e) => onChange({ ...c, showLegend: e.target.checked })}
              />
              Chú thích
            </label>
            <label className="inline-flex items-center gap-1">
              <input
                type="checkbox"
                checked={c.showValues}
                onChange={(e) => onChange({ ...c, showValues: e.target.checked })}
              />
              Hiện số liệu
            </label>
          </div>

          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-slate-500">
              Nhãn trục (cách nhau dấu phẩy)
            </label>
            <input
              type="text"
              value={c.labels.join(', ')}
              onChange={(e) => {
                const nextLabels = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                const safeLabels = nextLabels.length > 0 ? nextLabels : ['Mục 1'];
                const nextSeries = c.series.map((s) => ({
                  ...s,
                  values: safeLabels.map((_, idx) => s.values[idx] ?? 0),
                }));
                onChange({ ...c, labels: safeLabels, series: nextSeries });
              }}
              className={inputCls}
            />
          </div>

          <div className="space-y-1.5">
            {c.series.map((s, si) => (
              <div key={si} className="rounded border border-slate-200 bg-slate-50/70 p-1.5 space-y-1">
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={s.name}
                    placeholder="Tên chuỗi"
                    onChange={(e) => {
                      const next = [...c.series];
                      next[si] = { ...s, name: e.target.value };
                      onChange({ ...c, series: next });
                    }}
                    className={inputCls}
                  />
                  {c.series.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onChange({ ...c, series: c.series.filter((_, idx) => idx !== si) })}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={s.values.join(', ')}
                  placeholder="Số liệu cách nhau dấu phẩy"
                  onChange={(e) => {
                    const parsed = e.target.value
                      .split(',')
                      .map((v) => Number(v.trim()));
                    if (parsed.some((n) => !Number.isFinite(n))) {
                      onError?.('Vui lòng chỉ nhập số hợp lệ cho dữ liệu biểu đồ.');
                      return;
                    }
                    const next = [...c.series];
                    next[si] = {
                      ...s,
                      values: c.labels.map((_, idx) => parsed[idx] ?? 0),
                    };
                    onChange({ ...c, series: next });
                  }}
                  className={inputCls}
                />
              </div>
            ))}
            {c.chartType !== 'pie' && c.chartType !== 'donut' && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...c,
                    series: [
                      ...c.series,
                      { name: `Chuỗi ${c.series.length + 1}`, values: c.labels.map(() => 0) },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
              >
                <Plus className="h-3 w-3" /> Thêm chuỗi số liệu
              </button>
            )}
          </div>
        </div>
      );
    }

    case 'table': {
      const tbl = component as TableComponent;
      return (
        <div className="space-y-2">
          <div className="overflow-x-auto rounded border border-slate-200">
            <table className="w-full text-[11px]">
              <thead className="bg-slate-100">
                <tr>
                  {tbl.headers.map((h, ci) => (
                    <th key={ci} className="p-1">
                      <input
                        type="text"
                        value={h}
                        onChange={(e) => {
                          const nextHeaders = [...tbl.headers];
                          nextHeaders[ci] = e.target.value;
                          onChange({ ...tbl, headers: nextHeaders });
                        }}
                        className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px] font-semibold outline-none focus:border-teal-500"
                      />
                    </th>
                  ))}
                  <th className="w-6" />
                </tr>
              </thead>
              <tbody>
                {tbl.rows.map((row, ri) => (
                  <tr key={ri} className="border-t border-slate-200">
                    {tbl.headers.map((_, ci) => (
                      <td key={ci} className="p-1">
                        <input
                          type="text"
                          value={row[ci] ?? ''}
                          onChange={(e) => {
                            const nextRows = tbl.rows.map((r) => [...r]);
                            nextRows[ri][ci] = e.target.value;
                            onChange({ ...tbl, rows: nextRows });
                          }}
                          className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px] outline-none focus:border-teal-500"
                        />
                      </td>
                    ))}
                    <td className="p-0.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          onChange({ ...tbl, rows: tbl.rows.filter((_, idx) => idx !== ri) })
                        }
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onChange({ ...tbl, rows: [...tbl.rows, tbl.headers.map(() => '')] })
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
            >
              <Plus className="h-3 w-3" /> Thêm hàng
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...tbl,
                  headers: [...tbl.headers, `Cột ${tbl.headers.length + 1}`],
                  rows: tbl.rows.map((r) => [...r, '']),
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:underline"
            >
              <Plus className="h-3 w-3" /> Thêm cột
            </button>
          </div>
        </div>
      );
    }

    case 'image': {
      const img = component as ImageComponent;
      return (
        <div className="space-y-2">
          <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
            <Upload className="h-3.5 w-3.5" />
            <span>Tải ảnh lên (PNG / JPG / WebP ≤ 1.5MB)</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                if (file.size > 1.5 * 1024 * 1024) {
                  onError?.('Ảnh vượt quá 1.5MB. Vui lòng chọn ảnh nhỏ hơn để đảm bảo lưu trên trình duyệt.');
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    onChange({ ...img, dataUrl: reader.result });
                  }
                };
                reader.readAsDataURL(file);
              }}
            />
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            <select
              value={img.fit}
              onChange={(e) => onChange({ ...img, fit: e.target.value as ImageComponent['fit'] })}
              className={inputCls}
            >
              <option value="contain">Vừa khung</option>
              <option value="cover">Phủ kín</option>
            </select>
            <input
              type="text"
              value={img.caption ?? ''}
              placeholder="Chú thích ảnh"
              onChange={(e) => onChange({ ...img, caption: e.target.value })}
              className={`col-span-2 ${inputCls}`}
            />
          </div>
        </div>
      );
    }

    case 'icon-label': {
      const il = component as IconLabelComponent;
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-8 gap-1">
            {BUSINESS_ICONS.map(({ name, label, Icon }) => (
              <button
                key={name}
                type="button"
                title={label}
                onClick={() => onChange({ ...il, iconName: name })}
                className={`flex h-7 items-center justify-center rounded border ${
                  il.iconName === name
                    ? 'border-teal-500 bg-teal-50 text-teal-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
          <input
            type="text"
            value={il.title}
            placeholder="Tiêu đề ngắn"
            onChange={(e) => onChange({ ...il, title: e.target.value })}
            className={inputCls}
          />
          <textarea
            rows={2}
            value={il.description}
            placeholder="Mô tả ý hỗ trợ..."
            onChange={(e) => onChange({ ...il, description: e.target.value })}
            className={inputCls}
          />
        </div>
      );
    }

    case 'big-icon': {
      const bi = component as BigIconComponent;
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-8 gap-1">
            {BUSINESS_ICONS.map(({ name, label, Icon }) => (
              <button
                key={name}
                type="button"
                title={label}
                onClick={() => onChange({ ...bi, iconName: name })}
                className={`flex h-7 items-center justify-center rounded border ${
                  bi.iconName === name
                    ? 'border-teal-500 bg-teal-50 text-teal-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700">
              <input
                type="checkbox"
                checked={bi.showCaption}
                onChange={(e) => onChange({ ...bi, showCaption: e.target.checked })}
              />
              Hiện chữ phía dưới
            </label>
            <select
              value={bi.size ?? 'lg'}
              onChange={(e) => onChange({ ...bi, size: e.target.value as BigIconComponent['size'] })}
              className="w-24 rounded border border-slate-200 bg-white px-1.5 py-1 text-[10.5px] outline-none focus:border-teal-500"
            >
              <option value="md">Vừa</option>
              <option value="lg">Lớn</option>
              <option value="xl">Rất lớn</option>
            </select>
          </div>
          {bi.showCaption && (
            <input
              type="text"
              value={bi.caption}
              placeholder="Nhãn ngắn dưới icon..."
              onChange={(e) => onChange({ ...bi, caption: e.target.value })}
              className={inputCls}
            />
          )}
        </div>
      );
    }

    case 'callout': {
      const co = component as CalloutComponent;
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            <select
              value={co.tone}
              onChange={(e) => onChange({ ...co, tone: e.target.value as SemanticTone })}
              className={inputCls}
            >
              <option value="info">Thông tin</option>
              <option value="success">Điểm sáng</option>
              <option value="warning">Cảnh báo</option>
              <option value="danger">Rủi ro</option>
            </select>
            <input
              type="text"
              value={co.label}
              placeholder="Nhãn (vd: KẾT LUẬN)"
              onChange={(e) => onChange({ ...co, label: e.target.value })}
              className={`col-span-2 ${inputCls}`}
            />
          </div>
          <textarea
            rows={2}
            value={co.text}
            placeholder="Nội dung kết luận hoặc khuyến nghị ngắn gọn..."
            onChange={(e) => onChange({ ...co, text: e.target.value })}
            className={inputCls}
          />
        </div>
      );
    }

    case 'progress-bar': {
      const pb = component as ProgressBarComponent;
      return (
        <div className="space-y-2">
          <select
            value={pb.tone ?? 'accent'}
            onChange={(e) =>
              onChange({ ...pb, tone: e.target.value as ProgressBarComponent['tone'] })
            }
            className={inputCls}
          >
            <option value="accent">Màu nhấn (Accent)</option>
            <option value="primary">Màu chính (Primary)</option>
            <option value="success">Xanh lá (Hoàn thành)</option>
            <option value="warning">Vàng cam (Đang theo dõi)</option>
          </select>
          <div className="space-y-1.5">
            {pb.items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center gap-1">
                <input
                  type="text"
                  value={item.label}
                  placeholder="Tên mục tiêu"
                  onChange={(e) => {
                    const next = [...pb.items];
                    next[idx] = { ...item, label: e.target.value };
                    onChange({ ...pb, items: next });
                  }}
                  className={`col-span-6 ${inputCls}`}
                />
                <input
                  type="number"
                  min={0}
                  max={item.max ?? 100}
                  value={item.value}
                  onChange={(e) => {
                    const next = [...pb.items];
                    next[idx] = { ...item, value: Number(e.target.value) || 0 };
                    onChange({ ...pb, items: next });
                  }}
                  className={`col-span-3 ${inputCls}`}
                />
                <input
                  type="text"
                  value={item.displayText ?? ''}
                  placeholder="%"
                  onChange={(e) => {
                    const next = [...pb.items];
                    next[idx] = { ...item, displayText: e.target.value };
                    onChange({ ...pb, items: next });
                  }}
                  className={`col-span-2 ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...pb,
                      items: pb.items.length > 1 ? pb.items.filter((_, i) => i !== idx) : pb.items,
                    })
                  }
                  className="col-span-1 flex justify-center text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...pb,
                items: [...pb.items, { label: `Chỉ tiêu ${pb.items.length + 1}`, value: 60, max: 100 }],
              })
            }
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
          >
            <Plus className="h-3 w-3" /> Thêm thanh tiến độ
          </button>
        </div>
      );
    }

    case 'badges': {
      const bg = component as BadgesComponent;
      return (
        <div className="space-y-1.5">
          {bg.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 items-center gap-1">
              <input
                type="text"
                value={item.text}
                placeholder="Nhãn trạng thái"
                onChange={(e) => {
                  const next = [...bg.items];
                  next[idx] = { ...item, text: e.target.value };
                  onChange({ ...bg, items: next });
                }}
                className={`col-span-7 ${inputCls}`}
              />
              <select
                value={item.tone}
                onChange={(e) => {
                  const next = [...bg.items];
                  next[idx] = { ...item, tone: e.target.value as BadgeTone };
                  onChange({ ...bg, items: next });
                }}
                className={`col-span-4 ${inputCls}`}
              >
                <option value="neutral">Xám</option>
                <option value="primary">Xanh dương</option>
                <option value="success">Xanh lá</option>
                <option value="warning">Vàng cam</option>
                <option value="danger">Đỏ</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...bg,
                    items: bg.items.length > 1 ? bg.items.filter((_, i) => i !== idx) : bg.items,
                  })
                }
                className="col-span-1 flex justify-center text-slate-400 hover:text-red-600"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...bg,
                items: [...bg.items, { text: 'Đang triển khai', tone: 'primary' }],
              })
            }
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
          >
            <Plus className="h-3 w-3" /> Thêm nhãn
          </button>
        </div>
      );
    }

    case 'divider': {
      const dv = component as DividerComponent;
      return (
        <div className="grid grid-cols-3 gap-1.5">
          <input
            type="text"
            value={dv.label ?? ''}
            placeholder="Nhãn phân cách (tùy chọn)"
            onChange={(e) => onChange({ ...dv, label: e.target.value })}
            className={`col-span-2 ${inputCls}`}
          />
          <select
            value={dv.align ?? 'left'}
            onChange={(e) => onChange({ ...dv, align: e.target.value as DividerComponent['align'] })}
            className={inputCls}
          >
            <option value="left">Trái</option>
            <option value="center">Giữa</option>
          </select>
        </div>
      );
    }

    case 'mini-steps': {
      const ms = component as MiniStepsComponent;
      return (
        <div className="space-y-2">
          <select
            value={ms.direction ?? 'horizontal'}
            onChange={(e) =>
              onChange({ ...ms, direction: e.target.value as SplitDirection })
            }
            className={inputCls}
          >
            <option value="horizontal">Chạy ngang (1 → 2 → 3)</option>
            <option value="vertical">Xếp dọc (trên xuống dưới)</option>
          </select>
          <div className="space-y-1.5">
            {ms.items.map((step, idx) => (
              <div key={idx} className="space-y-1 rounded border border-slate-200 bg-slate-50/70 p-1.5">
                <div className="flex items-center gap-1">
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[9px] font-bold text-white">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={step.title}
                    placeholder={`Bước ${idx + 1}`}
                    onChange={(e) => {
                      const next = [...ms.items];
                      next[idx] = { ...step, title: e.target.value };
                      onChange({ ...ms, items: next });
                    }}
                    className={inputCls}
                  />
                  <button
                    type="button"
                    disabled={ms.items.length <= 2}
                    onClick={() =>
                      onChange({ ...ms, items: ms.items.filter((_, i) => i !== idx) })
                    }
                    className="rounded p-0.5 text-slate-400 hover:text-red-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <input
                  type="text"
                  value={step.description ?? ''}
                  placeholder="Mô tả ngắn (tùy chọn)"
                  onChange={(e) => {
                    const next = [...ms.items];
                    next[idx] = { ...step, description: e.target.value };
                    onChange({ ...ms, items: next });
                  }}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
          {ms.items.length < 5 && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...ms,
                  items: [...ms.items, { title: `Bước ${ms.items.length + 1}`, description: '' }],
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
            >
              <Plus className="h-3 w-3" /> Thêm bước (tối đa 5)
            </button>
          )}
        </div>
      );
    }
  }
}
