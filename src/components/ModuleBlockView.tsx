import { Fragment, type ReactNode } from 'react';
import { parseRichText } from '../core/richText';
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
  DiagramComponent,
  DividerComponent,
  IconLabelComponent,
  ImageComponent,
  KeyValueComponent,
  KpiComponent,
  Module,
  ProgressBarComponent,
  SlideComponent,
  SpacerComponent,
  SubModule,
  TableComponent,
  TextComponent,
  TimelineComponent,
} from '../types/deck';
import { getBusinessIcon } from '../core/icons';
import { normalizeColumnWeights } from '../core/layouts';
import type { DensityWarning } from '../core/densityCheck';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  GripVertical,
  Minus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

function renderRichText(text: string) {
  const segments = parseRichText(text);
  return segments.map((seg, idx) => {
    let node: ReactNode = seg.text;
    if (seg.italic) {
      node = <em className="italic">{node}</em>;
    }
    if (seg.bold) {
      node = <strong className="font-bold">{node}</strong>;
    }
    if (seg.highlight) {
      node = (
        <mark className="rounded-xs bg-amber-200/85 px-0.5 text-inherit">
          {node}
        </mark>
      );
    }
    return <Fragment key={idx}>{node}</Fragment>;
  });
}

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
      <div className="flex min-h-0 w-full flex-1 flex-col rounded bg-white/70 p-1.5">
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" className="min-h-0 h-full w-full flex-1">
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
      <div className="flex min-h-0 w-full flex-1 flex-col rounded bg-white/70 p-1.5">
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" className="min-h-0 h-full w-full flex-1">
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
    <div className="flex min-h-0 w-full flex-1 flex-col rounded bg-white/70 p-1.5">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" className="min-h-0 h-full w-full flex-1">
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
              <li key={i}>{b ? renderRichText(b) : <span className="italic opacity-50">Empty bullet</span>}</li>
            ))}
          </ul>
        );
      }
      if (t.mode === 'numbered') {
        return (
          <ol className={`list-decimal space-y-0.5 pl-4 leading-snug ${sizeClass}`} style={{ color: brandKit.colors.text }}>
            {t.bullets.map((b, i) => (
              <li key={i}>{b ? renderRichText(b) : <span className="italic opacity-50">Empty item</span>}</li>
            ))}
          </ol>
        );
      }
      return (
        <p className={`whitespace-pre-wrap leading-snug ${sizeClass}`} style={{ color: brandKit.colors.text }}>
          {t.content ? renderRichText(t.content) : <span className="italic opacity-50">Enter short text...</span>}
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
              {renderRichText(k.value)}
            </span>
            {k.unit && (
              <span className="text-[9px] font-medium" style={{ color: brandKit.colors.mutedText }}>
                {renderRichText(k.unit)}
              </span>
            )}
          </div>
          <div
            className={`mt-0.5 text-[9px] leading-tight ${isCentered ? '' : isRight ? 'pr-1' : 'pl-1'}`}
            style={{ color: brandKit.colors.text }}
          >
            {renderRichText(k.label)}
          </div>
          {k.showTrend !== false && k.trendText && (
            <div
              className={`mt-0.5 flex items-center gap-1 text-[8px] font-semibold leading-tight ${
                isCentered ? 'justify-center' : isRight ? 'justify-end pr-1' : 'pl-1'
              }`}
              style={{ color: trendColor }}
            >
              <TrendIcon className="h-2.5 w-2.5" />
              <span>{renderRichText(k.trendText)}</span>
            </div>
          )}
        </div>
      );
    }

    case 'chart':
      return <ChartPreview cmp={cmp as ChartComponent} brandKit={brandKit} />;

    case 'table': {
      const tbl = cmp as TableComponent;
      const zebra = tbl.zebra !== false;
      const hideV = tbl.hideVerticalBorders === true;
      const getAlignCls = (ci: number) => {
        const a = tbl.columnAligns?.[ci] ?? (ci === 0 ? 'left' : 'right');
        return a === 'center' ? 'text-center' : a === 'right' ? 'text-right' : 'text-left';
      };
      const highlightBg = `${brandKit.colors.accent}22`;
      const hasCustomWidths = Boolean(tbl.columnWeights && tbl.columnWeights.length > 0);
      const colWeights = normalizeColumnWeights(tbl.headers.length, tbl.columnWeights);
      const totalColWeight = colWeights.reduce((sum, w) => sum + w, 0);
      return (
        <div
          className="overflow-hidden rounded border"
          style={{ borderColor: brandKit.colors.border }}
        >
          <table className={`w-full border-collapse text-[9px] ${hasCustomWidths ? 'table-fixed' : ''}`}>
            {hasCustomWidths && (
              <colgroup>
                {colWeights.map((w, ci) => (
                  <col key={ci} style={{ width: `${(w / totalColWeight) * 100}%` }} />
                ))}
              </colgroup>
            )}
            <thead>
              <tr className="text-[10px]" style={{ backgroundColor: brandKit.colors.primary, color: '#FFFFFF' }}>
                {tbl.headers.map((h, i) => {
                  const isHlCol = tbl.highlightCol === i;
                  return (
                    <th
                      key={i}
                      className={`px-1.5 py-1 font-semibold ${getAlignCls(i)}`}
                      style={{
                        fontFamily: brandKit.fonts.heading,
                        backgroundColor: isHlCol ? brandKit.colors.accent : brandKit.colors.primary,
                        borderLeft: !hideV && i > 0 ? `1px solid ${brandKit.colors.border}55` : undefined,
                      }}
                    >
                      {renderRichText(h)}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {tbl.rows.map((row, ri) => {
                const isHlRow = tbl.highlightRow === ri;
                const rowBg = isHlRow
                  ? highlightBg
                  : zebra && ri % 2 === 1
                    ? brandKit.colors.surface
                    : brandKit.colors.background;
                return (
                  <tr
                    key={ri}
                    style={{
                      backgroundColor: rowBg,
                      color: isHlRow ? brandKit.colors.primary : brandKit.colors.text,
                      borderTop: `1px solid ${brandKit.colors.border}`,
                    }}
                  >
                    {tbl.headers.map((_, ci) => {
                      const isHlCol = tbl.highlightCol === ci;
                      const isHl = isHlRow || isHlCol;
                      return (
                        <td
                          key={ci}
                          className={`px-1.5 py-1 ${getAlignCls(ci)} ${
                            isHl ? 'font-bold' : ci === 0 ? 'font-medium' : ''
                          }`}
                          style={{
                            backgroundColor: isHlCol && !isHlRow ? highlightBg : undefined,
                            color: isHl ? brandKit.colors.primary : undefined,
                            borderLeft: !hideV && ci > 0 ? `1px solid ${brandKit.colors.border}` : undefined,
                          }}
                        >
                          {renderRichText(row[ci] ?? '')}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }

    case 'image': {
      const img = cmp as ImageComponent;
      return (
        <div className="flex min-h-0 w-full flex-1 flex-col gap-1">
          {img.dataUrl ? (
            <img
              src={img.dataUrl}
              alt={img.caption || 'Slide image'}
              className={`min-h-0 w-full flex-1 rounded ${img.fit === 'cover' ? 'object-cover' : 'object-contain'}`}
            />
          ) : (
            <div className="flex min-h-10 w-full flex-1 items-center justify-center rounded border border-dashed border-slate-300 text-[9.5px] text-slate-400">
              No image selected
            </div>
          )}
          {img.caption && (
            <p className="shrink-0 text-center text-[8.5px] italic" style={{ color: brandKit.colors.mutedText }}>
              {renderRichText(img.caption)}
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
              {renderRichText(il.title)}
            </div>
            {il.description && (
              <div className="mt-0.5 text-[9px] leading-snug" style={{ color: brandKit.colors.text }}>
                {renderRichText(il.description)}
              </div>
            )}
          </div>
        </div>
      );
    }

    case 'spacer': {
      const sp = cmp as SpacerComponent;
      const heightIn =
        typeof sp.customHeightIn === 'number' && Number.isFinite(sp.customHeightIn) && sp.customHeightIn > 0
          ? sp.customHeightIn
          : sp.size === 'sm'
            ? 0.15
            : sp.size === 'lg'
              ? 0.5
              : sp.size === 'xl'
                ? 0.8
                : 0.3;
      const heightPx = Math.round(heightIn * 72);
      const arrow = sp.arrow ?? 'none';
      const ArrowIcon =
        arrow === 'down'
          ? ArrowDown
          : arrow === 'up'
            ? ArrowUp
            : arrow === 'right'
              ? ArrowRight
              : arrow === 'left'
                ? ArrowLeft
                : null;
      const iconPx = Math.max(11, Math.min(28, heightPx - 2));
      return (
        <div
          className="relative flex w-full shrink-0 items-center justify-center rounded border border-dashed border-transparent transition-colors hover:border-slate-300/80"
          style={{ height: `${heightPx}px` }}
          title={`Spacer (${heightIn.toFixed(2)} in)`}
        >
          {ArrowIcon && (
            <ArrowIcon
              style={{ width: `${iconPx}px`, height: `${iconPx}px`, color: brandKit.colors.accent }}
              strokeWidth={2.2}
            />
          )}
        </div>
      );
    }

    case 'big-icon': {
      const bi = cmp as BigIconComponent;
      const Icon = getBusinessIcon(bi.iconName);
      const boxCls =
        bi.size === 'sm' ? 'h-7 w-7' : bi.size === 'md' ? 'h-10 w-10' : 'h-13 w-13';
      const iconCls =
        bi.size === 'sm' ? 'h-4 w-4' : bi.size === 'md' ? 'h-5 w-5' : 'h-7 w-7';
      const captionPos = bi.captionPosition ?? 'bottom';
      const captionMode = bi.captionMode ?? 'paragraph';
      const bullets = (bi.captionBullets ?? []).filter((b) => b.trim().length > 0);
      const hasCaptionContent =
        bi.showCaption &&
        (captionMode === 'bullets' ? bullets.length > 0 : Boolean(bi.caption.trim()));
      const isRight = captionPos === 'right';

      return (
        <div
          className={`flex gap-2 py-1 ${
            isRight
              ? 'w-full flex-row items-center justify-start'
              : 'flex-col items-center justify-center'
          }`}
        >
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
          {hasCaptionContent && (
            <div className={isRight ? 'min-w-0 flex-1 text-left' : 'max-w-full text-center'}>
              {captionMode === 'bullets' ? (
                <ul
                  className={`list-disc space-y-0.5 pl-3.5 text-[9px] leading-snug ${
                    isRight ? 'text-left' : 'inline-block text-left'
                  }`}
                  style={{ color: brandKit.colors.text }}
                >
                  {bullets.map((b, i) => (
                    <li key={i}>{renderRichText(b)}</li>
                  ))}
                </ul>
              ) : (
                <div
                  className="whitespace-pre-wrap text-[9px] leading-snug"
                  style={{ color: brandKit.colors.text, fontFamily: brandKit.fonts.body }}
                >
                  {renderRichText(bi.caption)}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    case 'callout': {
      const co = cmp as CalloutComponent;
      const toneMap = {
        info: { bg: '#EFF6FF', accent: brandKit.colors.primary, label: brandKit.colors.primary, defaultIcon: 'info' },
        success: { bg: '#ECFDF5', accent: '#059669', label: '#065F46', defaultIcon: 'check-circle' },
        warning: { bg: '#FFFBEB', accent: '#D97706', label: '#92400E', defaultIcon: 'alert-triangle' },
        danger: { bg: '#FEF2F2', accent: '#DC2626', label: '#991B1B', defaultIcon: 'shield-check' },
      }[co.tone];
      const CalloutIcon = co.showIcon ? getBusinessIcon(co.iconName || toneMap.defaultIcon) : null;
      return (
        <div
          className="relative overflow-hidden rounded-r-md px-2.5 py-1.5"
          style={{ backgroundColor: toneMap.bg, borderLeft: `3.5px solid ${toneMap.accent}` }}
        >
          {(CalloutIcon || co.label.trim()) && (
            <div className="flex h-3 items-center gap-1.5">
              {CalloutIcon && (
                <CalloutIcon
                  className="h-3 w-3 shrink-0"
                  style={{ color: toneMap.accent }}
                />
              )}
              {co.label.trim() && (
                <div
                  className="text-[10px] font-bold uppercase tracking-wider leading-none"
                  style={{ color: toneMap.label, fontFamily: brandKit.fonts.heading }}
                >
                  {renderRichText(co.label)}
                </div>
              )}
            </div>
          )}
          <div className="mt-0.5 text-left text-[9px] leading-snug" style={{ color: brandKit.colors.text }}>
            {renderRichText(co.text)}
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
                    {renderRichText(item.label)}
                  </span>
                  <span className="shrink-0 font-bold" style={{ color: brandKit.colors.primary }}>
                    {item.displayText?.trim() ? renderRichText(item.displayText) : `${Math.round(pct)}%`}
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
                className="inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-bold leading-none"
                style={{ backgroundColor: colors.bg, color: colors.fg, borderColor: colors.bd }}
              >
                {renderRichText(item.text)}
              </span>
            );
          })}
        </div>
      );
    }

    case 'divider': {
      const dv = cmp as DividerComponent;
      const hasLabel = Boolean(dv.label?.trim());
      if (dv.direction === 'vertical') {
        return (
          <div className="flex h-full min-h-8 flex-1 flex-col items-center justify-center gap-1.5 py-0.5">
            {hasLabel && dv.align === 'center' && (
              <div className="w-px flex-1" style={{ backgroundColor: brandKit.colors.border }} />
            )}
            {hasLabel && (
              <span
                className="shrink-0 text-[9px] font-bold uppercase tracking-wider"
                style={{
                  color: brandKit.colors.mutedText,
                  fontFamily: brandKit.fonts.heading,
                  writingMode: 'vertical-rl',
                  transform: 'rotate(180deg)',
                }}
              >
                {renderRichText(dv.label ?? '')}
              </span>
            )}
            <div className="w-px flex-1" style={{ backgroundColor: brandKit.colors.border }} />
          </div>
        );
      }
      return (
        <div className="flex items-center gap-2 py-0.5">
          {hasLabel && dv.align === 'center' && (
            <div className="h-px flex-1" style={{ backgroundColor: brandKit.colors.border }} />
          )}
          {hasLabel && (
            <span
              className="shrink-0 text-[9px] font-bold uppercase tracking-wider"
              style={{ color: brandKit.colors.mutedText, fontFamily: brandKit.fonts.heading }}
            >
              {renderRichText(dv.label ?? '')}
            </span>
          )}
          <div className="h-px flex-1" style={{ backgroundColor: brandKit.colors.border }} />
        </div>
      );
    }

    case 'timeline': {
      const tl = cmp as TimelineComponent;
      const items = tl.items;
      const showDate = tl.showDate !== false;
      if (items.length === 0) return null;
      const dotColor = (status?: TimelineComponent['items'][number]['status']) =>
        status === 'done'
          ? '#059669'
          : status === 'in-progress'
            ? brandKit.colors.accent
            : '#94A3B8';

      if ((tl.direction ?? 'horizontal') === 'vertical') {
        return (
          <div className="relative space-y-2 py-0.5 pl-5">
            {items.length > 1 && (
              <div
                className="absolute bottom-2 left-[7px] top-2 w-[1.5px]"
                style={{ backgroundColor: brandKit.colors.border }}
              />
            )}
            {items.map((item, i) => (
              <div key={i} className="relative">
                <span
                  className="absolute -left-5 top-1 h-3 w-3 rounded-full border-2 border-white shadow-2xs"
                  style={{ backgroundColor: dotColor(item.status) }}
                />
                <div className="flex items-baseline gap-1.5">
                  {showDate && item.date && (
                    <span
                      className="shrink-0 text-[10px] font-bold uppercase"
                      style={{ color: dotColor(item.status), fontFamily: brandKit.fonts.heading }}
                    >
                      {renderRichText(item.date)}
                    </span>
                  )}
                  <span
                    className="truncate text-[10px] font-bold leading-tight"
                    style={{ color: brandKit.colors.primary, fontFamily: brandKit.fonts.heading }}
                  >
                    {renderRichText(item.title)}
                  </span>
                </div>
                {item.description && (
                  <div className="text-[9px] leading-snug" style={{ color: brandKit.colors.mutedText }}>
                    {renderRichText(item.description)}
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      }

      return (
        <div className="relative w-full py-1">
          {items.length > 1 && (
            <div
              className={`absolute left-4 right-4 h-[2px] ${showDate ? 'top-[22px]' : 'top-[9px]'}`}
              style={{ backgroundColor: brandKit.colors.border }}
            />
          )}
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
            {items.map((item, i) => (
              <div key={i} className="relative flex flex-col items-center text-center">
                {showDate && (
                  <span
                    className="mb-1 text-[10px] font-bold uppercase leading-none"
                    style={{ color: dotColor(item.status), fontFamily: brandKit.fonts.heading }}
                  >
                    {renderRichText(item.date)}
                  </span>
                )}
                <span
                  className="relative z-10 h-3 w-3 rounded-full border-2 border-white shadow-2xs"
                  style={{ backgroundColor: dotColor(item.status) }}
                />
                <div
                  className="mt-1 line-clamp-2 text-[10px] font-bold leading-tight"
                  style={{ color: brandKit.colors.primary, fontFamily: brandKit.fonts.heading }}
                >
                  {renderRichText(item.title)}
                </div>
                {item.description && (
                  <div className="mt-0.5 line-clamp-2 text-[9px] leading-snug" style={{ color: brandKit.colors.mutedText }}>
                    {renderRichText(item.description)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'key-value': {
      const kv = cmp as KeyValueComponent;
      if (kv.items.length === 0) return null;
      const valColCount = Math.max(1, kv.items[0]?.values.length ?? 1);
      const defaultKvWeights = [1.4, ...Array.from({ length: valColCount }, () => 1)];
      const colWeights = normalizeColumnWeights(valColCount + 1, kv.columnWeights, defaultKvWeights);
      return (
        <div className="w-full divide-y" style={{ borderColor: brandKit.colors.border }}>
          {kv.items.map((row, ri) => (
            <div
              key={ri}
              className="grid items-baseline gap-2 py-1 text-[9px]"
              style={{
                borderColor: brandKit.colors.border,
                gridTemplateColumns: colWeights.map((w) => `minmax(0, ${w}fr)`).join(' '),
              }}
            >
              <span
                className="min-w-0 truncate text-left font-medium"
                style={{ color: brandKit.colors.mutedText }}
              >
                {renderRichText(row.key)}
              </span>
              {Array.from({ length: valColCount }).map((_, ci) => (
                <span
                  key={ci}
                  className="min-w-0 truncate text-right font-bold"
                  style={{ color: brandKit.colors.primary, fontFamily: brandKit.fonts.heading }}
                >
                  {renderRichText(row.values[ci] ?? '')}
                </span>
              ))}
            </div>
          ))}
        </div>
      );
    }

    case 'diagram': {
      const dg = cmp as DiagramComponent;
      const palette = [
        brandKit.colors.primary,
        brandKit.colors.accent,
        brandKit.colors.secondary,
      ];
      const pick = (i: number) => palette[i % palette.length];
      const isHierarchy = dg.diagramType === 'hierarchy';
      const n = Math.max(
        isHierarchy ? 2 : 3,
        Math.min(isHierarchy ? 5 : 6, dg.count ?? (isHierarchy ? 3 : 4))
      );

      if (dg.diagramType === 'list') {
        const gap = 12;
        const barH = (200 - gap * (n - 1)) / n;
        return (
          <div className="flex h-full min-h-[70px] w-full items-center justify-center">
            <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
              {Array.from({ length: n }).map((_, i) => {
                const y = 10 + i * (barH + gap);
                return (
                  <g key={i}>
                    <rect
                      x="12"
                      y={y}
                      width="376"
                      height={barH}
                      rx="8"
                      fill={brandKit.colors.surface}
                      stroke={brandKit.colors.border}
                      strokeWidth="1.5"
                    />
                    <rect x="12" y={y} width="26" height={barH} rx="6" fill={pick(i)} />
                  </g>
                );
              })}
            </svg>
          </div>
        );
      }

      if (dg.diagramType === 'process') {
        const gap = 8;
        const totalW = 384;
        const stepW = (totalW - gap * (n - 1)) / n;
        const tip = Math.min(22, stepW * 0.28);
        return (
          <div className="flex h-full min-h-[70px] w-full items-center justify-center">
            <svg viewBox="0 0 400 140" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
              {Array.from({ length: n }).map((_, i) => {
                const x = 8 + i * (stepW + gap);
                const points =
                  i === 0
                    ? `${x},18 ${x + stepW - tip},18 ${x + stepW},70 ${x + stepW - tip},122 ${x},122`
                    : `${x},18 ${x + stepW - tip},18 ${x + stepW},70 ${x + stepW - tip},122 ${x},122 ${x + tip},70`;
                return <polygon key={i} points={points} fill={pick(i)} opacity={0.92} />;
              })}
            </svg>
          </div>
        );
      }

      if (dg.diagramType === 'cycle') {
        const cx = 120;
        const cy = 120;
        const ringR = 76;
        const nodeR = Math.max(18, Math.min(28, 128 / n));
        return (
          <div className="flex h-full min-h-[80px] w-full items-center justify-center">
            <svg viewBox="0 0 240 240" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
              <circle
                cx={cx}
                cy={cy}
                r={ringR}
                fill="none"
                stroke={brandKit.colors.border}
                strokeWidth="4"
              />
              {Array.from({ length: n }).map((_, i) => {
                const a1 = (i * 2 * Math.PI) / n - Math.PI / 2;
                const a2 = ((i + 0.5) * 2 * Math.PI) / n - Math.PI / 2;
                const ax = cx + ringR * Math.cos(a2);
                const ay = cy + ringR * Math.sin(a2);
                const deg = (a2 * 180) / Math.PI + 90;
                const nx = cx + ringR * Math.cos(a1);
                const ny = cy + ringR * Math.sin(a1);
                return (
                  <g key={i}>
                    <g transform={`translate(${ax},${ay}) rotate(${deg})`}>
                      <polygon points="-5,-5 6,0 -5,5" fill={brandKit.colors.accent} />
                    </g>
                    <circle
                      cx={nx}
                      cy={ny}
                      r={nodeR}
                      fill={pick(i)}
                      stroke={brandKit.colors.background}
                      strokeWidth="3"
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        );
      }

      if (dg.diagramType === 'hierarchy') {
        const gap = 14;
        const childW = (372 - gap * (n - 1)) / n;
        const rootW = Math.min(130, Math.max(96, childW * 1.15));
        const rootX = (400 - rootW) / 2;
        const firstCenterX = 14 + childW / 2;
        const lastCenterX = 14 + (n - 1) * (childW + gap) + childW / 2;
        return (
          <div className="flex h-full min-h-[80px] w-full items-center justify-center">
            <svg viewBox="0 0 400 210" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
              <line x1="200" y1="68" x2="200" y2="108" stroke={brandKit.colors.border} strokeWidth="3" />
              <line x1={firstCenterX} y1="108" x2={lastCenterX} y2="108" stroke={brandKit.colors.border} strokeWidth="3" />
              <rect x={rootX} y="16" width={rootW} height="52" rx="8" fill={brandKit.colors.primary} />
              {Array.from({ length: n }).map((_, i) => {
                const cx = 14 + i * (childW + gap) + childW / 2;
                return (
                  <g key={i}>
                    <line x1={cx} y1="108" x2={cx} y2="136" stroke={brandKit.colors.border} strokeWidth="3" />
                    <rect
                      x={14 + i * (childW + gap)}
                      y="136"
                      width={childW}
                      height="56"
                      rx="8"
                      fill={pick(i + 1)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        );
      }

      if (dg.diagramType === 'column-chart') {
        const baseHeights = [0.42, 0.72, 0.56, 0.92, 0.64, 0.8];
        const gap = 16;
        const innerW = 340;
        const barW = (innerW - gap * (n - 1)) / n;
        const baseY = 198;
        const maxBarH = 168;
        return (
          <div className="flex h-full min-h-[80px] w-full items-center justify-center">
            <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
              <line x1="22" y1={baseY} x2="382" y2={baseY} stroke={brandKit.colors.border} strokeWidth="3" />
              {Array.from({ length: n }).map((_, i) => {
                const bh = maxBarH * baseHeights[i % baseHeights.length];
                return (
                  <rect
                    key={i}
                    x={30 + i * (barW + gap)}
                    y={baseY - bh}
                    width={barW}
                    height={bh}
                    rx="4"
                    fill={pick(i)}
                  />
                );
              })}
            </svg>
          </div>
        );
      }

      if (dg.diagramType === 'bar-chart') {
        const baseWidths = [0.48, 0.84, 0.62, 0.96, 0.7, 0.55];
        const gap = 12;
        const innerH = 180;
        const barH = (innerH - gap * (n - 1)) / n;
        const startX = 28;
        const maxBarW = 346;
        return (
          <div className="flex h-full min-h-[80px] w-full items-center justify-center">
            <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
              <line x1={startX} y1="14" x2={startX} y2="206" stroke={brandKit.colors.border} strokeWidth="3" />
              {Array.from({ length: n }).map((_, i) => {
                const bw = maxBarW * baseWidths[i % baseWidths.length];
                return (
                  <rect
                    key={i}
                    x={startX}
                    y={20 + i * (barH + gap)}
                    width={bw}
                    height={barH}
                    rx="4"
                    fill={pick(i)}
                  />
                );
              })}
            </svg>
          </div>
        );
      }

      if (dg.diagramType === 'pie-chart') {
        const baseWeights = [34, 24, 18, 12, 7, 5];
        const sliceWeights = Array.from({ length: n }, (_, i) => baseWeights[i % baseWeights.length]);
        const total = sliceWeights.reduce((s, v) => s + v, 0);
        const cx = 120;
        const cy = 120;
        const r = 98;
        let acc = -Math.PI / 2;
        return (
          <div className="flex h-full min-h-[80px] w-full items-center justify-center">
            <svg viewBox="0 0 240 240" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
              {sliceWeights.map((wt, i) => {
                const angle = (wt / total) * Math.PI * 2;
                const x1 = cx + r * Math.cos(acc);
                const y1 = cy + r * Math.sin(acc);
                acc += angle;
                const x2 = cx + r * Math.cos(acc);
                const y2 = cy + r * Math.sin(acc);
                const largeArc = angle > Math.PI ? 1 : 0;
                const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
                return (
                  <path
                    key={i}
                    d={d}
                    fill={pick(i)}
                    stroke={brandKit.colors.background}
                    strokeWidth="2.5"
                  />
                );
              })}
            </svg>
          </div>
        );
      }

      // Pyramid
      const topY = 12;
      const botY = 208;
      const totalH = botY - topY;
      const gap = 5;
      const layerH = (totalH - gap * (n - 1)) / n;
      const halfMax = 182;
      return (
        <div className="flex h-full min-h-[80px] w-full items-center justify-center">
          <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
            {Array.from({ length: n }).map((_, i) => {
              const y1 = topY + i * (layerH + gap);
              const y2 = y1 + layerH;
              const topHalf = ((i / n) * halfMax);
              const botHalf = (((i + 1) / n) * halfMax);
              const points =
                i === 0
                  ? `200,${y1} ${200 + botHalf},${y2} ${200 - botHalf},${y2}`
                  : `${200 - topHalf},${y1} ${200 + topHalf},${y1} ${200 + botHalf},${y2} ${200 - botHalf},${y2}`;
              return <polygon key={i} points={points} fill={pick(i)} />;
            })}
          </svg>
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
  multiSelection?: { kind: 'component' | 'cell' | 'module'; ids: string[] } | null;
  scale: number;
  onSelectParent: () => void;
  onSelectSubModule?: (subModuleId: string, additive?: boolean) => void;
  onSelectComponent?: (subModuleId: string | null, componentId: string, additive?: boolean) => void;
  onReorderSubModules?: (parentId: string, activeId: string, overId: string) => void;
  depth: number;
}

function SubModuleNode({
  sub,
  brandKit,
  parentSelected,
  selectedSubModuleId,
  multiSelection,
  scale,
  onSelectParent,
  onSelectSubModule,
  onSelectComponent,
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
  const subMultiSelected =
    multiSelection?.kind === 'cell' && multiSelection.ids.includes(sub.id);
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
          border: sub.hideBorder
            ? 'none'
            : `1px solid ${subSelected ? brandKit.colors.accent : brandKit.colors.border}`,
          borderRadius: '5px',
        }
      : sub.style === 'tinted'
        ? {
            backgroundColor: brandKit.colors.surface,
            border: sub.hideBorder
              ? 'none'
              : `1px solid ${subSelected ? brandKit.colors.accent : brandKit.colors.border}`,
            borderRadius: '5px',
          }
        : {
            backgroundColor: 'transparent',
            borderTop: sub.hideBorder ? 'none' : `2px solid ${brandKit.colors.accent}`,
            borderRadius: '0px',
          };

  return (
    <div
      ref={setNodeRef}
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        const additive = e.ctrlKey || e.metaKey || e.shiftKey;
        if (!additive) onSelectParent();
        onSelectSubModule?.(sub.id, additive);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          onSelectParent();
          onSelectSubModule?.(sub.id, false);
        }
      }}
      className={`group/sub relative flex min-h-0 min-w-0 flex-col overflow-hidden transition-shadow ${
        depth >= 2 ? 'p-1' : 'p-1.5'
      } ${
        subMultiSelected
          ? 'ring-2 ring-sky-500 ring-offset-1'
          : subSelected
            ? 'ring-2 ring-teal-500/80'
            : 'hover:ring-1 hover:ring-slate-300'
      }`}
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
        <div className="mb-1 shrink-0 pr-4">
          <div
            className="truncate text-[10px] font-bold leading-tight"
            style={{ color: brandKit.colors.primary, fontFamily: brandKit.fonts.heading }}
          >
            {sub.title}
          </div>
          <div className="mt-0.5 h-[2px] w-7 rounded-full" style={{ backgroundColor: brandKit.colors.accent }} />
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
              {sub.subModules!.map((child, idx) => (
                <Fragment key={child.id}>
                  {sub.showSubDividers && idx > 0 && (
                    <div
                      className={
                        childDirection === 'horizontal'
                          ? 'w-px shrink-0 self-stretch'
                          : 'h-px w-full shrink-0'
                      }
                      style={{ backgroundColor: brandKit.colors.border }}
                    />
                  )}
                  <SubModuleNode
                    sub={child}
                    brandKit={brandKit}
                    parentSelected={parentSelected}
                    selectedSubModuleId={selectedSubModuleId}
                    multiSelection={multiSelection}
                    scale={scale}
                    onSelectParent={onSelectParent}
                    onSelectSubModule={onSelectSubModule}
                    onSelectComponent={onSelectComponent}
                    onReorderSubModules={onReorderSubModules}
                    depth={depth + 1}
                  />
                </Fragment>
              ))}
            </SortableContext>
          </DndContext>
        </div>
      ) : (
        <div
          className={`flex min-h-0 flex-1 flex-col gap-1 overflow-hidden ${
            sub.contentVAlign === 'middle'
              ? 'justify-center'
              : sub.contentVAlign === 'bottom'
                ? 'justify-end'
                : 'justify-start'
          } ${
            sub.contentAlign === 'center'
              ? 'items-center text-center'
              : sub.contentAlign === 'right'
                ? 'items-end text-right'
                : 'items-stretch text-left'
          }`}
        >
          {sub.components.length === 0 ? (
            <div className="flex h-full min-h-5 w-full items-center justify-center rounded border border-dashed border-slate-300/80 px-1 text-center text-[8px] text-slate-400">
              Empty cell
            </div>
          ) : (
            sub.components.map((cmp) => {
              const cmpMultiSelected =
                multiSelection?.kind === 'component' && multiSelection.ids.includes(cmp.id);
              return (
              <div
                key={cmp.id}
                onClick={(e) => {
                  if (!onSelectComponent) return;
                  e.stopPropagation();
                  const additive = e.ctrlKey || e.metaKey || e.shiftKey;
                  if (!additive) {
                    onSelectParent();
                    onSelectSubModule?.(sub.id, false);
                  }
                  onSelectComponent(sub.id, cmp.id, additive);
                }}
                className={`${
                  onSelectComponent
                    ? `cursor-pointer rounded transition-shadow ${
                        cmpMultiSelected ? 'ring-2 ring-sky-500' : 'hover:ring-1 hover:ring-teal-400/70'
                      }`
                    : ''
                } ${
                  cmp.type === 'image' ||
                  cmp.type === 'chart' ||
                  cmp.type === 'diagram' ||
                  (cmp.type === 'divider' && cmp.direction === 'vertical')
                    ? 'flex min-h-0 w-full flex-1 flex-col'
                    : cmp.type === 'big-icon' && sub.contentAlign && sub.contentAlign !== 'left'
                      ? 'max-w-full'
                      : 'w-full'
                }`}
              >
                <ComponentPreview cmp={cmp} brandKit={brandKit} />
              </div>
              );
            })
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
  multiSelection?: { kind: 'component' | 'cell' | 'module'; ids: string[] } | null;
  scale?: number;
  warning: DensityWarning;
  onSelect: (additive?: boolean) => void;
  onSelectSubModule?: (subModuleId: string, additive?: boolean) => void;
  onSelectComponent?: (subModuleId: string | null, componentId: string, additive?: boolean) => void;
  onReorderSubModules?: (parentId: string, activeId: string, overId: string) => void;
  compact?: boolean;
}

export function ModuleBlockView({
  module,
  brandKit,
  isSelected,
  selectedSubModuleId,
  multiSelection,
  scale = 1,
  warning,
  onSelect,
  onSelectSubModule,
  onSelectComponent,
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
  const modMultiSelected =
    multiSelection?.kind === 'module' && multiSelection.ids.includes(module.id);
  const containerStyle =
    module.style === 'card'
      ? {
          backgroundColor: brandKit.colors.background,
          border: module.hideBorder
            ? 'none'
            : `1px solid ${isSelected ? brandKit.colors.accent : brandKit.colors.border}`,
          borderRadius: '6px',
        }
      : module.style === 'tinted'
        ? {
            backgroundColor: brandKit.colors.surface,
            border: module.hideBorder
              ? 'none'
              : `1px solid ${isSelected ? brandKit.colors.accent : brandKit.colors.border}`,
            borderRadius: '6px',
          }
        : {
            backgroundColor: 'transparent',
            borderTop: module.hideBorder ? 'none' : `2.5px solid ${brandKit.colors.accent}`,
            borderRadius: '0px',
          };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={(e) => onSelect(e.ctrlKey || e.metaKey || e.shiftKey)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(false);
        }
      }}
      className={`group relative flex h-full w-full flex-col overflow-hidden text-left transition-shadow ${
        modMultiSelected
          ? 'ring-2 ring-sky-500 ring-offset-1'
          : isSelected && !selectedSubModuleId
            ? 'ring-2 ring-teal-500/70 ring-offset-1'
            : 'hover:ring-1 hover:ring-slate-300'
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
            className="truncate text-[10px] font-bold leading-tight"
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
              {module.subModules!.map((sub, idx) => (
                <Fragment key={sub.id}>
                  {module.showSubDividers && idx > 0 && (
                    <div
                      className={
                        subDirection === 'horizontal'
                          ? 'w-px shrink-0 self-stretch'
                          : 'h-px w-full shrink-0'
                      }
                      style={{ backgroundColor: brandKit.colors.border }}
                    />
                  )}
                  <SubModuleNode
                    sub={sub}
                    brandKit={brandKit}
                    parentSelected={isSelected}
                    selectedSubModuleId={selectedSubModuleId}
                    multiSelection={multiSelection}
                    scale={scale}
                    onSelectParent={() => onSelect(false)}
                    onSelectSubModule={onSelectSubModule}
                    onSelectComponent={onSelectComponent}
                    onReorderSubModules={onReorderSubModules}
                    depth={1}
                  />
                </Fragment>
              ))}
            </SortableContext>
          </DndContext>
        </div>
      ) : (
        <div
          className={`flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden ${
            module.contentVAlign === 'middle'
              ? 'justify-center'
              : module.contentVAlign === 'bottom'
                ? 'justify-end'
                : 'justify-start'
          } ${
            module.contentAlign === 'center'
              ? 'items-center text-center'
              : module.contentAlign === 'right'
                ? 'items-end text-right'
                : 'items-stretch text-left'
          }`}
        >
          {module.components.length === 0 ? (
            <div className="flex h-full min-h-12 w-full items-center justify-center rounded border border-dashed border-slate-300/80 px-2 text-center text-[9.5px] text-slate-400">
              Empty cell — click to add components
            </div>
          ) : (
            module.components.map((cmp) => {
              const cmpMultiSelected =
                multiSelection?.kind === 'component' && multiSelection.ids.includes(cmp.id);
              return (
              <div
                key={cmp.id}
                onClick={(e) => {
                  if (!onSelectComponent) return;
                  e.stopPropagation();
                  const additive = e.ctrlKey || e.metaKey || e.shiftKey;
                  if (!additive) onSelect(false);
                  onSelectComponent(null, cmp.id, additive);
                }}
                className={`${
                  onSelectComponent
                    ? `cursor-pointer rounded transition-shadow ${
                        cmpMultiSelected ? 'ring-2 ring-sky-500' : 'hover:ring-1 hover:ring-teal-400/70'
                      }`
                    : ''
                } ${
                  cmp.type === 'image' ||
                  cmp.type === 'chart' ||
                  cmp.type === 'diagram' ||
                  (cmp.type === 'divider' && cmp.direction === 'vertical')
                    ? 'flex min-h-0 w-full flex-1 flex-col'
                    : cmp.type === 'big-icon' && module.contentAlign && module.contentAlign !== 'left'
                      ? 'max-w-full'
                      : 'w-full'
                }`}
              >
                <ComponentPreview cmp={cmp} brandKit={brandKit} />
              </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
