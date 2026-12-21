import { AlignCenter, AlignLeft, AlignRight, Plus, Trash2, Upload } from 'lucide-react';
import type {
  BadgesComponent,
  BadgeTone,
  BigIconComponent,
  CalloutComponent,
  ChartComponent,
  DiagramComponent,
  DiagramKind,
  DividerComponent,
  IconLabelComponent,
  ImageComponent,
  KeyValueComponent,
  KpiComponent,
  ProgressBarComponent,
  SemanticTone,
  SlideComponent,
  SpacerArrowDirection,
  SpacerComponent,
  SpacerSize,
  SplitDirection,
  TableComponent,
  TextAlign,
  TextComponent,
  TimelineComponent,
  TimelineStatus,
} from '../types/deck';
import { BUSINESS_ICONS } from '../core/icons';
import { COLUMN_WEIGHT_OPTIONS, normalizeColumnWeights } from '../core/layouts';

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
              <option value="numbered">Numbered list</option>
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
                <Plus className="h-3 w-3" /> Add item
              </button>
            </div>
          )}
          <p className="text-[9.5px] text-slate-400">
            Tip: wrap keywords in <code>**bold**</code> to highlight.
          </p>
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
      const getColAlign = (ci: number): TextAlign =>
        tbl.columnAligns?.[ci] ?? (ci === 0 ? 'left' : 'right');
      const cycleAlign = (ci: number) => {
        const cur = getColAlign(ci);
        const nextAlign: TextAlign = cur === 'left' ? 'center' : cur === 'center' ? 'right' : 'left';
        const nextAligns = tbl.headers.map((_, idx) => (idx === ci ? nextAlign : getColAlign(idx)));
        onChange({ ...tbl, columnAligns: nextAligns });
      };
      const colWeights = normalizeColumnWeights(tbl.headers.length, tbl.columnWeights);
      const totalColWeight = colWeights.reduce((sum, w) => sum + w, 0);
      const updateColWeight = (ci: number, value: number) => {
        const nextWeights = colWeights.map((w, idx) => (idx === ci ? value : w));
        onChange({ ...tbl, columnWeights: nextWeights });
      };
      return (
        <div className="space-y-2">
          <div className="overflow-x-auto rounded border border-slate-200">
            <table className="w-full text-[11px]">
              <thead className="bg-slate-100">
                <tr>
                  {tbl.headers.map((h, ci) => (
                    <th key={ci} className="p-1">
                      <div className="space-y-0.5">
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
                        <button
                          type="button"
                          onClick={() => cycleAlign(ci)}
                          title={`Column ${ci + 1} align: ${getColAlign(ci)} (click to cycle)`}
                          className="w-full rounded border border-slate-200 bg-white py-0.5 text-[9px] font-semibold uppercase text-slate-600 hover:border-teal-400 hover:text-teal-700"
                        >
                          {getColAlign(ci) === 'left'
                            ? 'Left'
                            : getColAlign(ci) === 'center'
                              ? 'Center'
                              : 'Right'}
                        </button>
                      </div>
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
                  columnAligns: [...tbl.headers.map((_, i) => getColAlign(i)), 'right'],
                  ...(tbl.columnWeights ? { columnWeights: [...colWeights, 1] } : {}),
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:underline"
            >
              <Plus className="h-3 w-3" /> Add col
            </button>
          </div>
          {tbl.headers.length > 0 && (
            <div className="space-y-1 rounded border border-slate-200 bg-slate-50/60 p-2">
              <div className="flex items-center justify-between">
                <span className="text-[9.5px] font-semibold uppercase tracking-wide text-slate-500">
                  Column widths
                </span>
                {tbl.columnWeights && tbl.columnWeights.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...tbl, columnWeights: undefined })}
                    className="text-[9.5px] font-medium text-teal-700 hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="space-y-1">
                {tbl.headers.map((h, ci) => {
                  const wt = colWeights[ci];
                  const pct = Math.round((wt / totalColWeight) * 100);
                  return (
                    <div key={ci} className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate text-[10px] font-medium text-slate-700">
                        Col {ci + 1}{h.trim() ? ` (${h.trim()})` : ''} · {pct}%
                      </span>
                      <select
                        value={String(wt)}
                        onChange={(e) => updateColWeight(ci, Number(e.target.value))}
                        className="shrink-0 rounded border border-slate-200 bg-white px-1 py-0.5 text-[9.5px] outline-none focus:border-teal-500"
                      >
                        {COLUMN_WEIGHT_OPTIONS.map((opt) => (
                          <option key={opt} value={String(opt)}>
                            {opt}×
                          </option>
                        ))}
                        {!COLUMN_WEIGHT_OPTIONS.includes(wt) && (
                          <option value={String(wt)}>{wt}×</option>
                        )}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-1.5">
            <label className="inline-flex items-center gap-1.5 text-[10.5px] text-slate-700">
              <input
                type="checkbox"
                checked={tbl.zebra !== false}
                onChange={(e) => onChange({ ...tbl, zebra: e.target.checked })}
              />
              Zebra striping
            </label>
            <label className="inline-flex items-center gap-1.5 text-[10.5px] text-slate-700">
              <input
                type="checkbox"
                checked={tbl.hideVerticalBorders === true}
                onChange={(e) => onChange({ ...tbl, hideVerticalBorders: e.target.checked })}
              />
              No vertical borders
            </label>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="mb-0.5 block text-[9.5px] font-medium text-slate-500">
                Highlight row
              </label>
              <select
                value={tbl.highlightRow === null || tbl.highlightRow === undefined ? '' : String(tbl.highlightRow)}
                onChange={(e) =>
                  onChange({
                    ...tbl,
                    highlightRow: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                className={inputCls}
              >
                <option value="">None</option>
                {tbl.rows.map((_, ri) => (
                  <option key={ri} value={String(ri)}>
                    Row {ri + 1}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-0.5 block text-[9.5px] font-medium text-slate-500">
                Highlight col
              </label>
              <select
                value={tbl.highlightCol === null || tbl.highlightCol === undefined ? '' : String(tbl.highlightCol)}
                onChange={(e) =>
                  onChange({
                    ...tbl,
                    highlightCol: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                className={inputCls}
              >
                <option value="">None</option>
                {tbl.headers.map((h, ci) => (
                  <option key={ci} value={String(ci)}>
                    {h || `Col ${ci + 1}`}
                  </option>
                ))}
              </select>
            </div>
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
      const captionPos = bi.captionPosition ?? 'bottom';
      const captionMode = bi.captionMode ?? 'paragraph';
      const bullets = bi.captionBullets && bi.captionBullets.length > 0 ? bi.captionBullets : [bi.caption || ''];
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
              value={bi.size === 'xl' ? 'lg' : (bi.size ?? 'lg')}
              onChange={(e) => onChange({ ...bi, size: e.target.value as BigIconComponent['size'] })}
              className="w-24 rounded border border-slate-200 bg-white px-1.5 py-1 text-[10.5px] outline-none focus:border-teal-500"
            >
              <option value="sm">Small</option>
              <option value="md">Medium</option>
              <option value="lg">Large</option>
            </select>
          </div>
          {bi.showCaption && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={captionPos}
                  onChange={(e) =>
                    onChange({
                      ...bi,
                      captionPosition: e.target.value as BigIconComponent['captionPosition'],
                    })
                  }
                  title="Caption position"
                  className={inputCls}
                >
                  <option value="bottom">Bottom</option>
                  <option value="right">Right</option>
                </select>
                <select
                  value={captionMode}
                  onChange={(e) => {
                    const nextMode = e.target.value as BigIconComponent['captionMode'];
                    onChange({
                      ...bi,
                      captionMode: nextMode,
                      ...(nextMode === 'bullets' && (!bi.captionBullets || bi.captionBullets.length === 0)
                        ? { captionBullets: [bi.caption || 'Key point'] }
                        : {}),
                    });
                  }}
                  title="Caption format"
                  className={inputCls}
                >
                  <option value="paragraph">Short paragraph</option>
                  <option value="bullets">Bullet list</option>
                </select>
              </div>

              {captionMode === 'bullets' ? (
                <div className="space-y-1">
                  {bullets.map((b, i) => (
                    <div key={i} className="flex items-center gap-1">
                      <input
                        type="text"
                        value={b}
                        placeholder={`Point ${i + 1}`}
                        onChange={(e) => {
                          const next = [...bullets];
                          next[i] = e.target.value;
                          onChange({ ...bi, captionBullets: next });
                        }}
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = bullets.filter((_, idx) => idx !== i);
                          onChange({ ...bi, captionBullets: next.length > 0 ? next : [''] });
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => onChange({ ...bi, captionBullets: [...bullets, ''] })}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
                  >
                    <Plus className="h-3 w-3" /> Add bullet
                  </button>
                </div>
              ) : (
                <textarea
                  rows={2}
                  value={bi.caption}
                  placeholder="Short caption..."
                  onChange={(e) => onChange({ ...bi, caption: e.target.value })}
                  className={inputCls}
                />
              )}
            </div>
          )}
        </div>
      );
    }

    case 'callout': {
      const co = component as CalloutComponent;
      const showIcon = co.showIcon === true;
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
          <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700">
            <input
              type="checkbox"
              checked={showIcon}
              onChange={(e) => onChange({ ...co, showIcon: e.target.checked })}
            />
            Show icon
          </label>
          {showIcon && (
            <div className="grid grid-cols-8 gap-1">
              {BUSINESS_ICONS.map(({ name, label, Icon }) => (
                <button
                  key={name}
                  type="button"
                  title={label}
                  onClick={() => onChange({ ...co, iconName: name })}
                  className={`flex h-7 items-center justify-center rounded border ${
                    co.iconName === name
                      ? 'border-teal-500 bg-teal-50 text-teal-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          )}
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
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={dv.direction ?? 'horizontal'}
              onChange={(e) =>
                onChange({ ...dv, direction: e.target.value as SplitDirection })
              }
              className={inputCls}
            >
              <option value="horizontal">Horizontal</option>
              <option value="vertical">Vertical</option>
            </select>
            <select
              value={dv.align ?? 'left'}
              onChange={(e) =>
                onChange({ ...dv, align: e.target.value as DividerComponent['align'] })
              }
              className={inputCls}
            >
              <option value="left">Left / Top</option>
              <option value="center">Center</option>
            </select>
          </div>
          <input
            type="text"
            value={dv.label ?? ''}
            placeholder="Label (optional)"
            onChange={(e) => onChange({ ...dv, label: e.target.value })}
            className={inputCls}
          />
        </div>
      );
    }

    case 'diagram': {
      const dg = component as DiagramComponent;
      const isHierarchy = dg.diagramType === 'hierarchy';
      const maxCount = isHierarchy ? 5 : 6;
      const minCount = isHierarchy ? 2 : 3;
      const curCount = Math.max(minCount, Math.min(maxCount, dg.count ?? (isHierarchy ? 3 : 4)));
      return (
        <div className="space-y-2">
          <div>
            <label className="mb-0.5 block text-[9.5px] font-medium text-slate-500">
              Diagram type
            </label>
            <select
              value={dg.diagramType}
              onChange={(e) => {
                const nextType = e.target.value as DiagramKind;
                const nextMax = nextType === 'hierarchy' ? 5 : 6;
                const nextMin = nextType === 'hierarchy' ? 2 : 3;
                const clamped = Math.max(nextMin, Math.min(nextMax, dg.count ?? (nextType === 'hierarchy' ? 3 : 4)));
                onChange({ ...dg, diagramType: nextType, count: clamped });
              }}
              className={inputCls}
            >
              <option value="list">List</option>
              <option value="process">Process</option>
              <option value="cycle">Cycle</option>
              <option value="hierarchy">Hierarchy</option>
              <option value="pyramid">Pyramid</option>
              <option value="column-chart">Column</option>
              <option value="bar-chart">Bar</option>
              <option value="pie-chart">Pie</option>
            </select>
          </div>
          <div>
            <label className="mb-0.5 block text-[9.5px] font-medium text-slate-500">
              {isHierarchy ? 'Child nodes' : 'Shapes / layers'}
            </label>
            <select
              value={String(curCount)}
              onChange={(e) => onChange({ ...dg, count: Number(e.target.value) })}
              className={inputCls}
            >
              {Array.from({ length: maxCount - minCount + 1 }, (_, i) => minCount + i).map((n) => (
                <option key={n} value={String(n)}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <p className="text-[9.5px] text-slate-400">
            Simple shape-only diagram (no text), scales automatically to fill the cell.
          </p>
        </div>
      );
    }

    case 'spacer': {
      const sp = component as SpacerComponent;
      const isCustom = typeof sp.customHeightIn === 'number' && Number.isFinite(sp.customHeightIn);
      const selectVal = isCustom ? 'custom' : sp.size === 'xl' ? 'lg' : (sp.size ?? 'md');
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={selectVal}
              onChange={(e) => {
                const v = e.target.value;
                if (v === 'custom') {
                  onChange({ ...sp, customHeightIn: 0.4 });
                } else {
                  onChange({ ...sp, size: v as SpacerSize, customHeightIn: undefined });
                }
              }}
              className={inputCls}
            >
              <option value="sm">Small (0.15 in)</option>
              <option value="md">Medium (0.30 in)</option>
              <option value="lg">Large (0.50 in)</option>
              <option value="custom">Custom</option>
            </select>
            {isCustom && (
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step={0.05}
                  min={0.05}
                  max={2.5}
                  value={sp.customHeightIn}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    if (Number.isFinite(num) && num >= 0.05 && num <= 2.5) {
                      onChange({ ...sp, customHeightIn: num });
                    }
                  }}
                  className={inputCls}
                />
                <span className="shrink-0 text-[10px] text-slate-500">in</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <label className="shrink-0 text-[10px] font-medium text-slate-500">Arrow</label>
            <select
              value={sp.arrow ?? 'none'}
              onChange={(e) =>
                onChange({ ...sp, arrow: e.target.value as SpacerArrowDirection })
              }
              className={inputCls}
            >
              <option value="none">None</option>
              <option value="down">Down ↓</option>
              <option value="up">Up ↑</option>
              <option value="right">Right →</option>
              <option value="left">Left ←</option>
            </select>
          </div>
          <p className="text-[10px] text-slate-500">
            Adds empty space (or a directional arrow) between components.
          </p>
        </div>
      );
    }

    case 'timeline': {
      const tl = component as TimelineComponent;
      const showDate = tl.showDate !== false;
      return (
        <div className="space-y-2">
          <select
            value={tl.direction ?? 'horizontal'}
            onChange={(e) =>
              onChange({ ...tl, direction: e.target.value as SplitDirection })
            }
            className={inputCls}
          >
            <option value="horizontal">Horizontal timeline</option>
            <option value="vertical">Vertical timeline</option>
          </select>
          <label className="inline-flex items-center gap-1.5 text-[10.5px] text-slate-700">
            <input
              type="checkbox"
              checked={showDate}
              onChange={(e) => onChange({ ...tl, showDate: e.target.checked })}
            />
            Show top label (Q1, Q2, Q3…)
          </label>
          <div className="space-y-1.5">
            {tl.items.map((item, idx) => (
              <div key={idx} className="space-y-1 rounded border border-slate-200 bg-slate-50/70 p-1.5">
                <div className="grid grid-cols-12 items-center gap-1">
                  {showDate && (
                    <input
                      type="text"
                      value={item.date}
                      placeholder="Date"
                      onChange={(e) => {
                        const next = [...tl.items];
                        next[idx] = { ...item, date: e.target.value };
                        onChange({ ...tl, items: next });
                      }}
                      className={`col-span-4 ${inputCls}`}
                    />
                  )}
                  <select
                    value={item.status ?? 'upcoming'}
                    onChange={(e) => {
                      const next = [...tl.items];
                      next[idx] = { ...item, status: e.target.value as TimelineStatus };
                      onChange({ ...tl, items: next });
                    }}
                    className={`${showDate ? 'col-span-7' : 'col-span-11'} ${inputCls}`}
                  >
                    <option value="done">Done</option>
                    <option value="in-progress">In progress</option>
                    <option value="upcoming">Upcoming</option>
                  </select>
                  <button
                    type="button"
                    disabled={tl.items.length <= 2}
                    onClick={() =>
                      onChange({ ...tl, items: tl.items.filter((_, i) => i !== idx) })
                    }
                    className="col-span-1 flex justify-center text-slate-400 hover:text-red-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <input
                  type="text"
                  value={item.title}
                  placeholder="Milestone title"
                  onChange={(e) => {
                    const next = [...tl.items];
                    next[idx] = { ...item, title: e.target.value };
                    onChange({ ...tl, items: next });
                  }}
                  className={inputCls}
                />
                <input
                  type="text"
                  value={item.description ?? ''}
                  placeholder="Short description (optional)"
                  onChange={(e) => {
                    const next = [...tl.items];
                    next[idx] = { ...item, description: e.target.value };
                    onChange({ ...tl, items: next });
                  }}
                  className={inputCls}
                />
              </div>
            ))}
          </div>
          {tl.items.length < 6 && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...tl,
                  items: [
                    ...tl.items,
                    { date: `M${tl.items.length + 1}`, title: 'Milestone', description: '', status: 'upcoming' },
                  ],
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
            >
              <Plus className="h-3 w-3" /> Add milestone (max 6)
            </button>
          )}
        </div>
      );
    }

    case 'key-value': {
      const kv = component as KeyValueComponent;
      const valColCount = Math.max(1, kv.items[0]?.values.length ?? 1);
      const defaultKvWeights = [1.4, ...Array.from({ length: valColCount }, () => 1)];
      const colWeights = normalizeColumnWeights(valColCount + 1, kv.columnWeights, defaultKvWeights);
      const totalColWeight = colWeights.reduce((sum, w) => sum + w, 0);
      const updateColWeight = (ci: number, value: number) => {
        const nextWeights = colWeights.map((w, idx) => (idx === ci ? value : w));
        onChange({ ...kv, columnWeights: nextWeights });
      };
      return (
        <div className="space-y-2">
          <div className="space-y-1.5">
            {kv.items.map((row, ri) => (
              <div key={ri} className="flex items-center gap-1">
                <input
                  type="text"
                  value={row.key}
                  placeholder="Key"
                  onChange={(e) => {
                    const next = kv.items.map((r, i) =>
                      i === ri ? { ...r, key: e.target.value } : r
                    );
                    onChange({ ...kv, items: next });
                  }}
                  className={`${inputCls} flex-1 font-medium`}
                />
                {Array.from({ length: valColCount }).map((_, ci) => (
                  <input
                    key={ci}
                    type="text"
                    value={row.values[ci] ?? ''}
                    placeholder={`Val ${ci + 1}`}
                    onChange={(e) => {
                      const next = kv.items.map((r, i) => {
                        if (i !== ri) return r;
                        const nextVals = Array.from({ length: valColCount }, (_, k) =>
                          k === ci ? e.target.value : (r.values[k] ?? '')
                        );
                        return { ...r, values: nextVals };
                      });
                      onChange({ ...kv, items: next });
                    }}
                    className={`${inputCls} flex-1 text-right`}
                  />
                ))}
                <button
                  type="button"
                  disabled={kv.items.length <= 1}
                  onClick={() =>
                    onChange({ ...kv, items: kv.items.filter((_, i) => i !== ri) })
                  }
                  className="shrink-0 text-slate-400 hover:text-red-600 disabled:opacity-30"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...kv,
                  items: [
                    ...kv.items,
                    { key: 'Item', values: Array.from({ length: valColCount }, () => '') },
                  ],
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
            >
              <Plus className="h-3 w-3" /> Add row
            </button>
            {valColCount < 3 && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...kv,
                    items: kv.items.map((r) => ({ ...r, values: [...r.values, ''] })),
                    ...(kv.columnWeights ? { columnWeights: [...colWeights, 1] } : {}),
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:underline"
              >
                <Plus className="h-3 w-3" /> Add col
              </button>
            )}
            {valColCount > 1 && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...kv,
                    items: kv.items.map((r) => ({ ...r, values: r.values.slice(0, -1) })),
                    ...(kv.columnWeights
                      ? { columnWeights: colWeights.slice(0, valColCount) }
                      : {}),
                  })
                }
                className="text-[10.5px] font-medium text-slate-500 hover:text-red-600"
              >
                Remove col
              </button>
            )}
          </div>
          <div className="space-y-1 rounded border border-slate-200 bg-slate-50/60 p-2">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-wide text-slate-500">
                Column widths
              </span>
              {kv.columnWeights && kv.columnWeights.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange({ ...kv, columnWeights: undefined })}
                  className="text-[9.5px] font-medium text-teal-700 hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="space-y-1">
              {colWeights.map((wt, ci) => {
                const pct = Math.round((wt / totalColWeight) * 100);
                const label = ci === 0 ? 'Key' : `Val ${ci}`;
                return (
                  <div key={ci} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-[10px] font-medium text-slate-700">
                      {label} · {pct}%
                    </span>
                    <select
                      value={String(wt)}
                      onChange={(e) => updateColWeight(ci, Number(e.target.value))}
                      className="shrink-0 rounded border border-slate-200 bg-white px-1 py-0.5 text-[9.5px] outline-none focus:border-teal-500"
                    >
                      {COLUMN_WEIGHT_OPTIONS.map((opt) => (
                        <option key={opt} value={String(opt)}>
                          {opt}×
                        </option>
                      ))}
                      {!COLUMN_WEIGHT_OPTIONS.includes(wt) && (
                        <option value={String(wt)}>{wt}×</option>
                      )}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="text-[9.5px] text-slate-400">
            First column aligns left; all following columns align right.
          </p>
        </div>
      );
    }
  }
}
