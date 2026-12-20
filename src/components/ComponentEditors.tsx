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
              <option value="bullets">Bullet list</option>
              <option value="paragraph">Short paragraph</option>
            </select>
            <select
              value={t.fontSize ?? 'md'}
              onChange={(e) => onChange({ ...t, fontSize: e.target.value as TextComponent['fontSize'] })}
              className="w-24 rounded border border-slate-200 bg-white px-1.5 py-1 text-xs outline-none focus:border-teal-500"
            >
              <option value="sm">Small</option>
              <option value="md">Medium</option>
              <option value="lg">Large</option>
            </select>
          </div>

          {t.mode === 'paragraph' ? (
            <textarea
              rows={3}
              value={t.content}
              placeholder="Enter text..."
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
                    placeholder={`Point ${i + 1}`}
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
                <Plus className="h-3 w-3" /> Add bullet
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
              <label className="mb-0.5 block text-[10px] font-medium text-slate-500">Value</label>
              <input
                type="text"
                value={k.value}
                onChange={(e) => onChange({ ...k, value: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-0.5 block text-[10px] font-medium text-slate-500">Unit</label>
              <input
                type="text"
                value={k.unit ?? ''}
                placeholder="%, M, B..."
                onChange={(e) => onChange({ ...k, unit: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-slate-500">Label</label>
            <input
              type="text"
              value={k.label}
              onChange={(e) => onChange({ ...k, label: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <select
              value={k.showTrend === false ? 'none' : (k.trend ?? 'neutral')}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'none') {
                  onChange({ ...k, showTrend: false });
                } else {
                  onChange({ ...k, showTrend: true, trend: val as KpiComponent['trend'] });
                }
              }}
              className={inputCls}
            >
              <option value="up">▲ Up</option>
              <option value="down">▼ Down</option>
              <option value="neutral">• Flat</option>
              <option value="none">Hidden</option>
            </select>
            {k.showTrend !== false && (
              <input
                type="text"
                value={k.trendText ?? ''}
                placeholder="e.g. +12% YoY"
                onChange={(e) => onChange({ ...k, trendText: e.target.value })}
                className={`col-span-2 ${inputCls}`}
              />
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium text-slate-500">Align</span>
            <div className="inline-flex rounded border border-slate-200 bg-slate-50 p-0.5">
              {(
                [
                  { id: 'left', label: 'Left', Icon: AlignLeft },
                  { id: 'center', label: 'Center', Icon: AlignCenter },
                  { id: 'right', label: 'Right', Icon: AlignRight },
                ] as { id: TextAlign; label: string; Icon: typeof AlignLeft }[]
              ).map(({ id, label, Icon }) => {
                const active = (k.align ?? 'left') === id;
                return (
                  <button
                    key={id}
                    type="button"
                    title={`Align ${label.toLowerCase()}`}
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
              <option value="bar">Bar chart</option>
              <option value="hbar">Horizontal bar</option>
              <option value="line">Line chart</option>
              <option value="pie">Pie chart</option>
              <option value="donut">Donut chart</option>
            </select>
            <input
              type="text"
              value={c.title ?? ''}
              placeholder="Chart title"
              onChange={(e) => onChange({ ...c, title: e.target.value })}
              className={inputCls}
            />
          </div>
          {c.chartType === 'donut' && (
            <input
              type="text"
              value={c.centerText ?? ''}
              placeholder="Center text (e.g. $142.8M)"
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
              Legend
            </label>
            <label className="inline-flex items-center gap-1">
              <input
                type="checkbox"
                checked={c.showValues}
                onChange={(e) => onChange({ ...c, showValues: e.target.checked })}
              />
              Values
            </label>
          </div>

          <div>
            <label className="mb-0.5 block text-[10px] font-medium text-slate-500">
              Labels (comma-separated)
            </label>
            <input
              type="text"
              value={c.labels.join(', ')}
              onChange={(e) => {
                const nextLabels = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                const safeLabels = nextLabels.length > 0 ? nextLabels : ['Item 1'];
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
                    placeholder="Series name"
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
                  placeholder="Values (comma-separated)"
                  onChange={(e) => {
                    const parsed = e.target.value
                      .split(',')
                      .map((v) => Number(v.trim()));
                    if (parsed.some((n) => !Number.isFinite(n))) {
                      onError?.('Please enter valid numbers for chart data.');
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
                      { name: `Series ${c.series.length + 1}`, values: c.labels.map(() => 0) },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
              >
                <Plus className="h-3 w-3" /> Add series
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
              <Plus className="h-3 w-3" /> Add row
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...tbl,
                  headers: [...tbl.headers, `Col ${tbl.headers.length + 1}`],
                  rows: tbl.rows.map((r) => [...r, '']),
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:underline"
            >
              <Plus className="h-3 w-3" /> Add col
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
            <span>Upload image (PNG / JPG / WebP ≤ 1.5MB)</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                if (file.size > 1.5 * 1024 * 1024) {
                  onError?.('Image exceeds 1.5MB. Please choose a smaller file.');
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
              <option value="contain">Contain</option>
              <option value="cover">Cover</option>
            </select>
            <input
              type="text"
              value={img.caption ?? ''}
              placeholder="Caption"
              onChange={(e) => onChange({ ...img, caption: e.target.value })}
              className={`col-span-2 ${inputCls}`}
            />
          </div>
        </div>
      );
    }

    case 'icon-label': {
      const il = component as IconLabelComponent;
      const showIcon = il.showIcon !== false;
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700">
              <input
                type="checkbox"
                checked={showIcon}
                onChange={(e) => onChange({ ...il, showIcon: e.target.checked })}
              />
              Show icon
            </label>
            <div className="inline-flex rounded border border-slate-200 bg-slate-50 p-0.5">
              {(
                [
                  { id: 'left', label: 'Left', Icon: AlignLeft },
                  { id: 'center', label: 'Center', Icon: AlignCenter },
                  { id: 'right', label: 'Right', Icon: AlignRight },
                ] as { id: TextAlign; label: string; Icon: typeof AlignLeft }[]
              ).map(({ id, label, Icon }) => {
                const active = (il.align ?? 'left') === id;
                return (
                  <button
                    key={id}
                    type="button"
                    title={`Align ${label.toLowerCase()}`}
                    onClick={() => onChange({ ...il, align: id })}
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
          {showIcon && (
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
          )}
          <input
            type="text"
            value={il.title}
            placeholder="Short title"
            onChange={(e) => onChange({ ...il, title: e.target.value })}
            className={inputCls}
          />
          <textarea
            rows={2}
            value={il.description}
            placeholder="Supporting description..."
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
              Show caption
            </label>
            <select
              value={bi.size ?? 'lg'}
              onChange={(e) => onChange({ ...bi, size: e.target.value as BigIconComponent['size'] })}
              className="w-24 rounded border border-slate-200 bg-white px-1.5 py-1 text-[10.5px] outline-none focus:border-teal-500"
            >
              <option value="md">Medium</option>
              <option value="lg">Large</option>
              <option value="xl">X-Large</option>
            </select>
          </div>
          {bi.showCaption && (
            <input
              type="text"
              value={bi.caption}
              placeholder="Short caption..."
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
              <option value="info">Info</option>
              <option value="success">Success</option>
              <option value="warning">Warning</option>
              <option value="danger">Risk</option>
            </select>
            <input
              type="text"
              value={co.label}
              placeholder="Label (e.g. TAKEAWAY)"
              onChange={(e) => onChange({ ...co, label: e.target.value })}
              className={`col-span-2 ${inputCls}`}
            />
          </div>
          <textarea
            rows={2}
            value={co.text}
            placeholder="Concise takeaway or recommendation..."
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
            <option value="accent">Accent</option>
            <option value="primary">Primary</option>
            <option value="success">Success (Green)</option>
            <option value="warning">Warning (Amber)</option>
          </select>
          <div className="space-y-1.5">
            {pb.items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center gap-1">
                <input
                  type="text"
                  value={item.label}
                  placeholder="Metric name"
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
                items: [...pb.items, { label: `Metric ${pb.items.length + 1}`, value: 60, max: 100 }],
              })
            }
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
          >
            <Plus className="h-3 w-3" /> Add bar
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
                placeholder="Badge text"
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
                <option value="neutral">Gray</option>
                <option value="primary">Blue</option>
                <option value="success">Green</option>
                <option value="warning">Amber</option>
                <option value="danger">Red</option>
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
                items: [...bg.items, { text: 'In progress', tone: 'primary' }],
              })
            }
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
          >
            <Plus className="h-3 w-3" /> Add badge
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
            placeholder="Label (optional)"
            onChange={(e) => onChange({ ...dv, label: e.target.value })}
            className={`col-span-2 ${inputCls}`}
          />
          <select
            value={dv.align ?? 'left'}
            onChange={(e) => onChange({ ...dv, align: e.target.value as DividerComponent['align'] })}
            className={inputCls}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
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
            <option value="horizontal">Horizontal (1 → 2 → 3)</option>
            <option value="vertical">Vertical (top to bottom)</option>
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
                    placeholder={`Step ${idx + 1}`}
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
                  placeholder="Short description (optional)"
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
                  items: [...ms.items, { title: `Step ${ms.items.length + 1}`, description: '' }],
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
            >
              <Plus className="h-3 w-3" /> Add step (max 5)
            </button>
          )}
        </div>
      );
    }
  }
}
