import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import type {
  BadgesComponent,
  BigIconComponent,
  BrandKit,
  CalloutComponent,
  ChartComponent,
  DividerComponent,
  IconLabelComponent,
  ImageComponent,
  KpiComponent,
  MiniStepsComponent,
  Module,
  ProgressBarComponent,
  SlideComponent,
  SubModule,
  TableComponent,
  TextComponent,
} from '../types/deck';
import { getBusinessIcon } from '../core/icons';
import type { DensityWarning } from '../core/densityCheck';
import { AlertTriangle, GripVertical, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface ChartPreviewProps {
  cmp: ChartComponent;
  brandKit: BrandKit;
}

function ChartPreview({ cmp, brandKit }: ChartPreviewProps) {
  const palette = [
    brandKit.colors.primary,
    brandKit.colors.accent,
    brandKit.colors.secondary,
    '#64748B',
    '#D97706',
  ];

  const labels = cmp.labels;
  const series = cmp.series;
  if (labels.length === 0 || series.length === 0) {
    return (
      <div className="flex h-28 items-center justify-center rounded border border-dashed border-slate-300 text-xs text-slate-400">
        No chart data
      </div>
    );
  }

  const width = 320;
  const height = 148;
  const padL = 28;
  const padR = 12;
  const padT = cmp.title ? 20 : 10;
  const padB = cmp.showLegend ? 32 : 20;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  if (cmp.chartType === 'pie' || cmp.chartType === 'donut') {
    const isDonut = cmp.chartType === 'donut';
    const vals = series[0]?.values ?? [];
    const total = vals.reduce((s, v) => s + Math.max(0, v), 0) || 1;
    const cx = width * 0.34;
    const cy = padT + plotH * 0.5;
    const r = Math.min(plotW * 0.3, plotH * 0.45);
    let angleAcc = -Math.PI / 2;

    return (
      <div className="w-full rounded bg-white/70 p-1.5">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full">
          {cmp.title && (
            <text
              x={width / 2}
              y={14}
              textAnchor="middle"
              fill={brandKit.colors.primary}
              fontSize="11"
              fontWeight="700"
            >
              {cmp.title}
            </text>
          )}
          {vals.map((raw, i) => {
            const v = Math.max(0, raw);
            const sliceAngle = (v / total) * Math.PI * 2;
            const x1 = cx + r * Math.cos(angleAcc);
            const y1 = cy + r * Math.sin(angleAcc);
            angleAcc += sliceAngle;
            const x2 = cx + r * Math.cos(angleAcc);
            const y2 = cy + r * Math.sin(angleAcc);
            const largeArc = sliceAngle > Math.PI ? 1 : 0;
            const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
            return <path key={i} d={d} fill={palette[i % palette.length]} stroke="#fff" strokeWidth="1" />;
          })}
          {isDonut && (
            <>
              <circle cx={cx} cy={cy} r={r * 0.58} fill="#FFFFFF" />
              {cmp.centerText?.trim() && (
                <text
                  x={cx}
                  y={cy + 3.5}
                  textAnchor="middle"
                  fill={brandKit.colors.primary}
                  fontSize="10.5"
                  fontWeight="700"
                >
                  {cmp.centerText}
                </text>
              )}
            </>
          )}
          {labels.map((lbl, i) => {
            const v = Math.max(0, vals[i] ?? 0);
            const pct = Math.round((v / total) * 100);
            return (
              <g key={i} transform={`translate(${width * 0.62}, ${padT + 14 + i * 18})`}>
                <rect width="8" height="8" rx="2" fill={palette[i % palette.length]} />
                <text x="13" y="8" fill={brandKit.colors.text} fontSize="9.5">
                  {lbl}
                  {cmp.showValues ? ` (${pct}%)` : ''}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (cmp.chartType === 'hbar') {
    const allVals = series.flatMap((s) => s.values);
    const maxVal = Math.max(...allVals, 1) * 1.15;
    const labelW = 68;
    const hPlotW = width - labelW - 34;
    const rowH = plotH / Math.max(1, labels.length);
    return (
      <div className="w-full rounded bg-white/70 p-1.5">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full">
          {cmp.title && (
            <text
              x={width / 2}
              y={14}
              textAnchor="middle"
              fill={brandKit.colors.primary}
              fontSize="11"
              fontWeight="700"
            >
              {cmp.title}
            </text>
          )}
          {labels.map((lbl, li) => {
            const groupY = padT + li * rowH;
            const barH = Math.min(14, (rowH * 0.72) / Math.max(1, series.length));
            const startY = groupY + (rowH - barH * series.length) / 2;
            return (
              <g key={li}>
                <text
                  x={labelW - 6}
                  y={groupY + rowH / 2 + 3}
                  textAnchor="end"
                  fill={brandKit.colors.mutedText}
                  fontSize="8.5"
                >
                  {lbl.length > 11 ? `${lbl.slice(0, 10)}…` : lbl}
                </text>
                {series.map((s, si) => {
                  const val = Math.max(0, s.values[li] ?? 0);
                  const bw = (val / maxVal) * hPlotW;
                  const by = startY + si * barH;
                  return (
                    <g key={si}>
                      <rect
                        x={labelW}
                        y={by}
                        width={Math.max(2, bw)}
                        height={Math.max(3, barH - 2)}
                        rx="2"
                        fill={palette[si % palette.length]}
                      />
                      {cmp.showValues && (
                        <text
                          x={labelW + bw + 4}
                          y={by + (barH - 2) / 2 + 2.5}
                          fill={brandKit.colors.text}
                          fontSize="7.5"
                          fontWeight="600"
                        >
                          {val}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
          {cmp.showLegend && (
            <g transform={`translate(${labelW}, ${height - 10})`}>
              {series.map((s, si) => (
                <g key={si} transform={`translate(${si * 80}, 0)`}>
                  <rect x="0" y="-6" width="8" height="6" rx="1" fill={palette[si % palette.length]} />
                  <text x="11" y="0" fill={brandKit.colors.mutedText} fontSize="8">
                    {s.name}
                  </text>
                </g>
              ))}
            </g>
          )}
        </svg>
      </div>
    );
  }

  const allVals = series.flatMap((s) => s.values);
  const maxVal = Math.max(...allVals, 1) * 1.15;
  const ticks = [0, 0.5, 1];

  return (
    <div className="w-full rounded bg-white/70 p-1.5">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full">
        {cmp.title && (
          <text
            x={width / 2}
            y={14}
            textAnchor="middle"
            fill={brandKit.colors.primary}
            fontSize="11"
            fontWeight="700"
          >
            {cmp.title}
          </text>
        )}

        {/* Horizontal grid lines */}
        {ticks.map((t, i) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={i}>
              <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="#E2E8F0" strokeWidth="1" />
              <text x={padL - 4} y={y + 3} textAnchor="end" fill={brandKit.colors.mutedText} fontSize="8">
                {Math.round(maxVal * t)}
              </text>
            </g>
          );
        })}

        {cmp.chartType === 'bar' &&
          labels.map((lbl, li) => {
            const groupW = plotW / labels.length;
            const barW = Math.min(24, (groupW * 0.72) / Math.max(1, series.length));
            const groupStart = padL + li * groupW + (groupW - barW * series.length) / 2;
            return (
              <g key={li}>
                {series.map((s, si) => {
                  const val = Math.max(0, s.values[li] ?? 0);
                  const bh = (val / maxVal) * plotH;
                  const x = groupStart + si * barW;
                  const y = padT + plotH - bh;
                  return (
                    <g key={si}>
                      <rect x={x} y={y} width={Math.max(4, barW - 2)} height={bh} rx="2" fill={palette[si % palette.length]} />
                      {cmp.showValues && (
                        <text
                          x={x + (barW - 2) / 2}
                          y={Math.max(padT + 8, y - 3)}
                          textAnchor="middle"
                          fill={brandKit.colors.text}
                          fontSize="7.5"
                          fontWeight="600"
                        >
                          {val}
                        </text>
                      )}
                    </g>
                  );
                })}
                <text
                  x={padL + li * groupW + groupW / 2}
                  y={padT + plotH + 12}
                  textAnchor="middle"
                  fill={brandKit.colors.mutedText}
                  fontSize="8.5"
                >
                  {lbl}
                </text>
              </g>
            );
          })}

        {cmp.chartType === 'line' && (
          <>
            {labels.map((lbl, li) => {
              const x =
                labels.length === 1
                  ? padL + plotW / 2
                  : padL + (li / (labels.length - 1)) * (plotW - 16) + 8;
              return (
                <text
                  key={li}
                  x={x}
                  y={padT + plotH + 12}
                  textAnchor="middle"
                  fill={brandKit.colors.mutedText}
                  fontSize="8.5"
                >
                  {lbl}
                </text>
              );
            })}
            {series.map((s, si) => {
              const color = palette[si % palette.length];
              const points = labels.map((_, li) => {
                const val = s.values[li] ?? 0;
                const x =
                  labels.length === 1
                    ? padL + plotW / 2
                    : padL + (li / (labels.length - 1)) * (plotW - 16) + 8;
                const y = padT + plotH - (Math.max(0, val) / maxVal) * plotH;
                return { x, y, val };
              });
              const poly = points.map((p) => `${p.x},${p.y}`).join(' ');
              return (
                <g key={si}>
                  <polyline fill="none" stroke={color} strokeWidth="2.2" points={poly} />
                  {points.map((p, pi) => (
                    <g key={pi}>
                      <circle cx={p.x} cy={p.y} r="3.2" fill={color} stroke="#fff" strokeWidth="1" />
                      {cmp.showValues && (
                        <text
                          x={p.x}
                          y={Math.max(padT + 8, p.y - 6)}
                          textAnchor="middle"
                          fill={brandKit.colors.text}
                          fontSize="7.5"
                          fontWeight="600"
                        >
                          {p.val}
                        </text>
                      )}
                    </g>
                  ))}
                </g>
              );
            })}
          </>
        )}

        {cmp.showLegend && (
          <g transform={`translate(${padL}, ${height - 10})`}>
            {series.map((s, si) => (
              <g key={si} transform={`translate(${si * 80}, 0)`}>
                <rect x="0" y="-6" width="8" height="6" rx="1" fill={palette[si % palette.length]} />
                <text x="11" y="0" fill={brandKit.colors.mutedText} fontSize="8">
                  {s.name}
                </text>
              </g>
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}

function ComponentPreview({ cmp, brandKit }: { cmp: SlideComponent; brandKit: BrandKit }) {
  switch (cmp.type) {
    case 'text': {
      const t = cmp as TextComponent;
      const sizeClass =
        t.fontSize === 'lg' ? 'text-[11.5px]' : t.fontSize === 'sm' ? 'text-[9px]' : 'text-[10px]';
      if (t.mode === 'bullets') {
        return (
          <ul className={`list-disc space-y-0.5 pl-3.5 leading-snug ${sizeClass}`} style={{ color: brandKit.colors.text }}>
            {t.bullets.map((b, i) => (
              <li key={i}>{b || <span className="italic opacity-50">Empty bullet</span>}</li>
            ))}
          </ul>
        );
      }
      return (
        <p className={`whitespace-pre-wrap leading-snug ${sizeClass}`} style={{ color: brandKit.colors.text }}>
          {t.content || <span className="italic opacity-50">Enter short text...</span>}
        </p>
      );
    }

    case 'kpi': {
      const k = cmp as KpiComponent;
      const TrendIcon = k.trend === 'up' ? TrendingUp : k.trend === 'down' ? TrendingDown : Minus;
      const trendColor =
        k.trend === 'up' ? '#059669' : k.trend === 'down' ? '#DC2626' : brandKit.colors.mutedText;
      const align = k.align ?? 'left';
      const isCentered = align === 'center';
      const isRight = align === 'right';
      return (
        <div
          className={`relative overflow-hidden rounded-md border px-2 py-1.5 ${
            isCentered ? 'text-center' : isRight ? 'text-right' : 'text-left'
          }`}
          style={{
            backgroundColor: brandKit.colors.background,
            borderColor: brandKit.colors.border,
          }}
        >
          {isCentered ? (
            <span
              className="absolute inset-x-1/4 top-0 h-[3px] rounded-b"
              style={{ backgroundColor: brandKit.colors.accent }}
            />
          ) : (
            <span
              className={`absolute bottom-1 top-1 w-1 ${isRight ? 'right-0 rounded-l' : 'left-0 rounded-r'}`}
              style={{ backgroundColor: brandKit.colors.accent }}
            />
          )}
          <div
            className={`flex items-baseline gap-1 ${
              isCentered ? 'justify-center pt-1' : isRight ? 'justify-end pr-1' : 'pl-1'
            }`}
          >
            <span
              className="text-[17px] font-bold leading-none tracking-tight"
              style={{ color: brandKit.colors.primary, fontFamily: brandKit.fonts.heading }}
            >
              {k.value}
            </span>
            {k.unit && (
              <span className="text-[9px] font-medium" style={{ color: brandKit.colors.mutedText }}>
                {k.unit}
              </span>
            )}
          </div>
          <div
            className={`mt-0.5 text-[9px] leading-tight ${isCentered ? '' : isRight ? 'pr-1' : 'pl-1'}`}
            style={{ color: brandKit.colors.text }}
          >
            {k.label}
          </div>
          {k.showTrend !== false && k.trendText && (
            <div
              className={`mt-0.5 flex items-center gap-1 text-[8px] font-semibold leading-tight ${
                isCentered ? 'justify-center' : isRight ? 'justify-end pr-1' : 'pl-1'
              }`}
              style={{ color: trendColor }}
            >
              <TrendIcon className="h-2.5 w-2.5" />
              <span>{k.trendText}</span>
            </div>
          )}
        </div>
      );
    }

    case 'chart':
      return <ChartPreview cmp={cmp as ChartComponent} brandKit={brandKit} />;

    case 'table': {
      const tbl = cmp as TableComponent;
      return (
        <div className="overflow-hidden rounded border" style={{ borderColor: brandKit.colors.border }}>
          <table className="w-full border-collapse text-[8.5px]">
            <thead>
              <tr style={{ backgroundColor: brandKit.colors.primary, color: '#FFFFFF' }}>
                {tbl.headers.map((h, i) => (
                  <th
                    key={i}
                    className={`px-1.5 py-1 font-semibold ${i === 0 ? 'text-left' : 'text-right'}`}
                    style={{ fontFamily: brandKit.fonts.heading }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tbl.rows.map((row, ri) => (
                <tr
                  key={ri}
                  style={{
                    backgroundColor: ri % 2 === 1 ? brandKit.colors.surface : brandKit.colors.background,
                    color: brandKit.colors.text,
                    borderTop: `1px solid ${brandKit.colors.border}`,
                  }}
                >
                  {tbl.headers.map((_, ci) => (
                    <td key={ci} className={`px-1.5 py-1 ${ci === 0 ? 'text-left font-medium' : 'text-right'}`}>
                      {row[ci] ?? ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    case 'image': {
      const img = cmp as ImageComponent;
      return (
        <div className="space-y-1">
          {img.dataUrl ? (
            <img
              src={img.dataUrl}
              alt={img.caption || 'Slide image'}
              className={`max-h-28 w-full rounded ${img.fit === 'cover' ? 'object-cover' : 'object-contain'}`}
            />
          ) : (
            <div className="flex h-20 items-center justify-center rounded border border-dashed border-slate-300 text-[9.5px] text-slate-400">
              No image selected
            </div>
          )}
          {img.caption && (
            <p className="text-center text-[8.5px] italic" style={{ color: brandKit.colors.mutedText }}>
              {img.caption}
            </p>
          )}
        </div>
      );
    }

    case 'icon-label': {
      const il = cmp as IconLabelComponent;
      const Icon = getBusinessIcon(il.iconName);
      const showIcon = il.showIcon !== false;
      const align = il.align ?? 'left';
      const isCentered = align === 'center';
      const isRight = align === 'right';
      return (
        <div
          className={`flex gap-2 ${
            isCentered
              ? 'flex-col items-center text-center'
              : isRight
                ? 'flex-row-reverse items-start text-right'
                : 'items-start text-left'
          }`}
        >
          {showIcon && (
            <div
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded border"
              style={{
                backgroundColor: brandKit.colors.surface,
                borderColor: brandKit.colors.border,
                color: brandKit.colors.primary,
              }}
            >
              <Icon className="h-3.5 w-3.5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-[10px] font-bold leading-tight" style={{ color: brandKit.colors.primary, fontFamily: brandKit.fonts.heading }}>
              {il.title}
            </div>
            {il.description && (
              <div className="mt-0.5 text-[9px] leading-snug" style={{ color: brandKit.colors.text }}>
                {il.description}
              </div>
            )}
          </div>
        </div>
      );
    }

    case 'big-icon': {
      const bi = cmp as BigIconComponent;
      const Icon = getBusinessIcon(bi.iconName);
      const boxCls =
        bi.size === 'xl' ? 'h-16 w-16' : bi.size === 'md' ? 'h-10 w-10' : 'h-13 w-13';
      const iconCls =
        bi.size === 'xl' ? 'h-9 w-9' : bi.size === 'md' ? 'h-5 w-5' : 'h-7 w-7';
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-1">
          <div
            className={`flex ${boxCls} shrink-0 items-center justify-center rounded-xl border`}
            style={{
              backgroundColor: brandKit.colors.surface,
              borderColor: brandKit.colors.border,
              color: brandKit.colors.primary,
            }}
          >
            <Icon className={iconCls} strokeWidth={1.8} />
          </div>
          {bi.showCaption && bi.caption.trim() && (
            <div
              className="text-center text-[9.5px] font-bold leading-tight"
              style={{ color: brandKit.colors.primary, fontFamily: brandKit.fonts.heading }}
            >
              {bi.caption}
            </div>
          )}
        </div>
      );
    }

    case 'callout': {
      const co = cmp as CalloutComponent;
      const toneMap = {
        info: { bg: '#EFF6FF', accent: brandKit.colors.primary, label: brandKit.colors.primary },
        success: { bg: '#ECFDF5', accent: '#059669', label: '#065F46' },
        warning: { bg: '#FFFBEB', accent: '#D97706', label: '#92400E' },
        danger: { bg: '#FEF2F2', accent: '#DC2626', label: '#991B1B' },
      }[co.tone];
      return (
        <div
          className="relative overflow-hidden rounded-r-md px-2.5 py-1.5"
          style={{ backgroundColor: toneMap.bg, borderLeft: `3.5px solid ${toneMap.accent}` }}
        >
          {co.label.trim() && (
            <div
              className="text-[8px] font-bold uppercase tracking-wider"
              style={{ color: toneMap.label, fontFamily: brandKit.fonts.heading }}
            >
              {co.label}
            </div>
          )}
          <div className="mt-0.5 text-[9.5px] leading-snug" style={{ color: brandKit.colors.text }}>
            {co.text}
          </div>
        </div>
      );
    }

    case 'progress-bar': {
      const pb = cmp as ProgressBarComponent;
      const barColor =
        pb.tone === 'primary'
          ? brandKit.colors.primary
          : pb.tone === 'success'
            ? '#059669'
            : pb.tone === 'warning'
              ? '#D97706'
              : brandKit.colors.accent;
      return (
        <div className="space-y-1.5">
          {pb.items.map((item, idx) => {
            const max = item.max && item.max > 0 ? item.max : 100;
            const pct = Math.max(0, Math.min(100, (item.value / max) * 100));
            return (
              <div key={idx} className="space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-[9px]">
                  <span className="truncate font-medium" style={{ color: brandKit.colors.text }}>
                    {item.label}
                  </span>
                  <span className="shrink-0 font-bold" style={{ color: brandKit.colors.primary }}>
                    {item.displayText?.trim() || `${Math.round(pct)}%`}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: barColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    case 'badges': {
      const bg = cmp as BadgesComponent;
      const badgePalette = {
        neutral: { bg: '#F1F5F9', fg: '#334155', bd: '#CBD5E1' },
        primary: { bg: '#E0F2FE', fg: brandKit.colors.primary, bd: '#BAE6FD' },
        success: { bg: '#DCFCE7', fg: '#166534', bd: '#86EFAC' },
        warning: { bg: '#FEF3C7', fg: '#92400E', bd: '#FCD34D' },
        danger: { bg: '#FEE2E2', fg: '#991B1B', bd: '#FCA5A5' },
      };
      return (
        <div className="flex flex-wrap gap-1">
          {bg.items.map((item, idx) => {
            const colors = badgePalette[item.tone] ?? badgePalette.neutral;
            return (
              <span
                key={idx}
                className="inline-flex items-center rounded-full border px-2 py-0.5 text-[8.5px] font-bold leading-none"
                style={{ backgroundColor: colors.bg, color: colors.fg, borderColor: colors.bd }}
              >
                {item.text}
              </span>
            );
          })}
        </div>
      );
    }

    case 'divider': {
      const dv = cmp as DividerComponent;
      const hasLabel = Boolean(dv.label?.trim());
      return (
        <div className="flex items-center gap-2 py-0.5">
          {hasLabel && dv.align === 'center' && (
            <div className="h-px flex-1" style={{ backgroundColor: brandKit.colors.border }} />
          )}
          {hasLabel && (
            <span
              className="shrink-0 text-[8px] font-bold uppercase tracking-wider"
              style={{ color: brandKit.colors.mutedText, fontFamily: brandKit.fonts.heading }}
            >
              {dv.label}
            </span>
          )}
          <div className="h-px flex-1" style={{ backgroundColor: brandKit.colors.border }} />
        </div>
      );
    }

    case 'mini-steps': {
      const ms = cmp as MiniStepsComponent;
      const items = ms.items;
      if (items.length === 0) return null;
      if ((ms.direction ?? 'horizontal') === 'vertical') {
        return (
          <div className="relative space-y-2 py-0.5 pl-6">
            {items.length > 1 && (
              <div
                className="absolute bottom-3 left-[9px] top-3 w-[1.5px]"
                style={{ backgroundColor: brandKit.colors.border }}
              />
            )}
            {items.map((step, i) => (
              <div key={i} className="relative">
                <span
                  className="absolute -left-6 top-0.5 flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white"
                  style={{
                    backgroundColor: i % 2 === 0 ? brandKit.colors.primary : brandKit.colors.accent,
                    fontFamily: brandKit.fonts.heading,
                  }}
                >
                  {i + 1}
                </span>
                <div
                  className="text-[9.5px] font-bold leading-tight"
                  style={{ color: brandKit.colors.primary, fontFamily: brandKit.fonts.heading }}
                >
                  {step.title}
                </div>
                {step.description && (
                  <div className="mt-0.5 text-[8.5px] leading-snug" style={{ color: brandKit.colors.text }}>
                    {step.description}
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      }

      return (
        <div className="relative py-1">
          {items.length > 1 && (
            <div
              className="absolute left-6 right-6 top-[13px] h-[1.5px]"
              style={{ backgroundColor: brandKit.colors.border }}
            />
          )}
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
          >
            {items.map((step, i) => (
              <div key={i} className="relative flex flex-col items-center text-center">
                <span
                  className="z-10 flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white ring-2 ring-white"
                  style={{
                    backgroundColor: i % 2 === 0 ? brandKit.colors.primary : brandKit.colors.accent,
                    fontFamily: brandKit.fonts.heading,
                  }}
                >
                  {i + 1}
                </span>
                <div
                  className="mt-1 line-clamp-1 text-[9px] font-bold leading-tight"
                  style={{ color: brandKit.colors.primary, fontFamily: brandKit.fonts.heading }}
                >
                  {step.title}
                </div>
                {step.description && (
                  <div className="mt-0.5 line-clamp-2 text-[8px] leading-tight" style={{ color: brandKit.colors.mutedText }}>
                    {step.description}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }
  }
}

interface SubModuleNodeProps {
  sub: SubModule;
  brandKit: BrandKit;
  parentSelected: boolean;
  selectedSubModuleId?: string | null;
  scale: number;
  onSelectParent: () => void;
  onSelectSubModule?: (subModuleId: string) => void;
  onReorderSubModules?: (parentId: string, activeId: string, overId: string) => void;
  depth: number;
}

function SubModuleNode({
  sub,
  brandKit,
  parentSelected,
  selectedSubModuleId,
  scale,
  onSelectParent,
  onSelectSubModule,
  onReorderSubModules,
  depth,
}: SubModuleNodeProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: sub.id,
  });

  const subSensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const subSelected = parentSelected && selectedSubModuleId === sub.id;
  const hasChildren = Boolean(sub.subModules && sub.subModules.length > 0);
  const childDirection = sub.subDirection ?? 'vertical';
  const safeScale = scale || 1;
  const scaledTransform = transform
    ? `translate3d(${transform.x / safeScale}px, ${transform.y / safeScale}px, 0)`
    : undefined;

  function handleChildDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorderSubModules?.(sub.id, String(active.id), String(over.id));
    }
  }

  const subStyle =
    sub.style === 'card'
      ? {
          backgroundColor: brandKit.colors.background,
          border: `1px solid ${subSelected ? brandKit.colors.accent : brandKit.colors.border}`,
          borderRadius: '5px',
        }
      : sub.style === 'tinted'
        ? {
            backgroundColor: brandKit.colors.surface,
            border: `1px solid ${subSelected ? brandKit.colors.accent : brandKit.colors.border}`,
            borderRadius: '5px',
          }
        : {
            backgroundColor: 'transparent',
            borderTop: `2px solid ${brandKit.colors.accent}`,
            borderRadius: '0px',
          };

  return (
    <div
      ref={setNodeRef}
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        onSelectParent();
        onSelectSubModule?.(sub.id);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          onSelectParent();
          onSelectSubModule?.(sub.id);
        }
      }}
      className={`group/sub relative flex min-h-0 min-w-0 flex-col overflow-hidden transition-shadow ${
        depth >= 2 ? 'p-1' : 'p-1.5'
      } ${subSelected ? 'ring-2 ring-teal-500/80' : 'hover:ring-1 hover:ring-slate-300'}`}
      style={{
        ...subStyle,
        flex: `${sub.weight && sub.weight > 0 ? sub.weight : 1} 1 0%`,
        transform: scaledTransform,
        transition,
        zIndex: isDragging ? 25 : undefined,
        opacity: isDragging ? 0.85 : 1,
      }}
    >
      {/* Sub-module drag handle */}
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => {
          e.stopPropagation();
          listeners?.onPointerDown?.(e);
        }}
        title="Drag to reorder sub-cell"
        className="absolute right-1 top-1 z-20 flex h-4 w-4 items-center justify-center rounded border border-slate-300 bg-white/95 text-slate-500 opacity-0 shadow-xs transition-opacity hover:text-slate-900 group-hover/sub:opacity-100"
      >
        <GripVertical className="h-2.5 w-2.5" />
      </button>

      {sub.showTitle !== false && sub.title.trim() && (
        <div className="mb-0.5 shrink-0 pr-4">
          <div
            className={`truncate font-bold leading-tight ${depth >= 2 ? 'text-[8.5px]' : 'text-[9.5px]'}`}
            style={{ color: brandKit.colors.primary, fontFamily: brandKit.fonts.heading }}
          >
            {sub.title}
          </div>
          <div className="mt-0.5 h-[1.5px] w-5 rounded-full" style={{ backgroundColor: brandKit.colors.accent }} />
        </div>
      )}

      {hasChildren ? (
        <div
          className={`flex min-h-0 flex-1 gap-1 overflow-hidden ${
            childDirection === 'horizontal' ? 'flex-row' : 'flex-col'
          }`}
        >
          <DndContext
            sensors={subSensors}
            collisionDetection={closestCenter}
            onDragEnd={handleChildDragEnd}
          >
            <SortableContext
              items={sub.subModules!.map((c) => c.id)}
              strategy={
                childDirection === 'horizontal'
                  ? horizontalListSortingStrategy
                  : verticalListSortingStrategy
              }
            >
              {sub.subModules!.map((child) => (
                <SubModuleNode
                  key={child.id}
                  sub={child}
                  brandKit={brandKit}
                  parentSelected={parentSelected}
                  selectedSubModuleId={selectedSubModuleId}
                  scale={scale}
                  onSelectParent={onSelectParent}
                  onSelectSubModule={onSelectSubModule}
                  onReorderSubModules={onReorderSubModules}
                  depth={depth + 1}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-hidden">
          {sub.components.length === 0 ? (
            <div className="flex h-full min-h-5 items-center justify-center rounded border border-dashed border-slate-300/80 px-1 text-center text-[8px] text-slate-400">
              Empty cell
            </div>
          ) : (
            sub.components.map((cmp) => (
              <ComponentPreview key={cmp.id} cmp={cmp} brandKit={brandKit} />
            ))
          )}
        </div>
      )}
    </div>
  );
}

interface ModuleBlockViewProps {
  module: Module;
  brandKit: BrandKit;
  isSelected: boolean;
  selectedSubModuleId?: string | null;
  scale?: number;
  warning: DensityWarning;
  onSelect: () => void;
  onSelectSubModule?: (subModuleId: string) => void;
  onReorderSubModules?: (parentId: string, activeId: string, overId: string) => void;
  compact?: boolean;
}

export function ModuleBlockView({
  module,
  brandKit,
  isSelected,
  selectedSubModuleId,
  scale = 1,
  warning,
  onSelect,
  onSelectSubModule,
  onReorderSubModules,
  compact = false,
}: ModuleBlockViewProps) {
  const hasSubModules = Boolean(module.subModules && module.subModules.length > 0);
  const subDirection = module.subDirection ?? 'vertical';
  const rootSubSensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  function handleRootSubDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorderSubModules?.(module.id, String(active.id), String(over.id));
    }
  }
  const containerStyle =
    module.style === 'card'
      ? {
          backgroundColor: brandKit.colors.background,
          border: `1px solid ${isSelected ? brandKit.colors.accent : brandKit.colors.border}`,
          borderRadius: '6px',
        }
      : module.style === 'tinted'
        ? {
            backgroundColor: brandKit.colors.surface,
            border: `1px solid ${isSelected ? brandKit.colors.accent : brandKit.colors.border}`,
            borderRadius: '6px',
          }
        : {
            backgroundColor: 'transparent',
            borderTop: `2.5px solid ${brandKit.colors.accent}`,
            borderRadius: '0px',
          };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`group relative flex h-full w-full flex-col overflow-hidden text-left transition-shadow ${
        isSelected && !selectedSubModuleId ? 'ring-2 ring-teal-500/70 ring-offset-1' : 'hover:ring-1 hover:ring-slate-300'
      }`}
      style={{
        ...containerStyle,
        padding: compact ? '6px' : module.style === 'minimal' ? '8px 4px 4px' : '10px 11px',
        fontFamily: brandKit.fonts.body,
      }}
    >
      {warning.isOverloaded && !compact && !hasSubModules && (
        <span
          title={warning.message}
          className={`absolute right-1.5 top-1.5 z-10 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[8.5px] font-semibold ${
            warning.severity === 'danger' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
          }`}
        >
          <AlertTriangle className="h-2.5 w-2.5" />
          {warning.severity === 'danger' ? 'Overflow' : 'Nearly full'}
        </span>
      )}

      {module.showTitle !== false && module.title.trim() && (
        <div className="mb-1 shrink-0 pr-6">
          <div
            className="truncate text-[11px] font-bold leading-tight"
            style={{ color: brandKit.colors.primary, fontFamily: brandKit.fonts.heading }}
          >
            {module.title}
          </div>
          <div className="mt-0.5 h-[2px] w-7 rounded-full" style={{ backgroundColor: brandKit.colors.accent }} />
        </div>
      )}

      {hasSubModules ? (
        <div
          className={`flex min-h-0 flex-1 gap-1.5 overflow-hidden ${
            subDirection === 'horizontal' ? 'flex-row' : 'flex-col'
          }`}
        >
          <DndContext
            sensors={rootSubSensors}
            collisionDetection={closestCenter}
            onDragEnd={handleRootSubDragEnd}
          >
            <SortableContext
              items={module.subModules!.map((s) => s.id)}
              strategy={
                subDirection === 'horizontal'
                  ? horizontalListSortingStrategy
                  : verticalListSortingStrategy
              }
            >
              {module.subModules!.map((sub) => (
                <SubModuleNode
                  key={sub.id}
                  sub={sub}
                  brandKit={brandKit}
                  parentSelected={isSelected}
                  selectedSubModuleId={selectedSubModuleId}
                  scale={scale}
                  onSelectParent={onSelect}
                  onSelectSubModule={onSelectSubModule}
                  onReorderSubModules={onReorderSubModules}
                  depth={1}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden">
          {module.components.length === 0 ? (
            <div className="flex h-full min-h-12 items-center justify-center rounded border border-dashed border-slate-300/80 px-2 text-center text-[9.5px] text-slate-400">
              Empty cell — click to add components
            </div>
          ) : (
            module.components.map((cmp) => (
              <ComponentPreview key={cmp.id} cmp={cmp} brandKit={brandKit} />
            ))
          )}
        </div>
      )}
    </div>
  );
}
