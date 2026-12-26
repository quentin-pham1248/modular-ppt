import PptxGenJS from 'pptxgenjs';
import { parseRichText } from './richText';
import type {
  BadgesComponent,
  BigIconComponent,
  BrandKit,
  CalloutComponent,
  ChartComponent,
  Deck,
  DiagramComponent,
  DividerComponent,
  IconLabelComponent,
  ImageComponent,
  KeyValueComponent,
  KpiComponent,
  ModularNode,
  ProgressBarComponent,
  Slide,
  SlideComponent,
  SpacerComponent,
  TableComponent,
  TextAlign,
  TextComponent,
  TimelineComponent,
  VerticalAlign,
} from '../types/deck';
import {
  BODY_LEFT,
  BODY_TOP,
  BODY_WIDTH,
  computeColumnWidths,
  getLayoutDefinition,
  resolveSlideSlots,
  SLIDE_HEIGHT_IN,
  SLIDE_WIDTH_IN,
  splitRectByWeights,
} from './layouts';
import type { RectInches } from './layouts';
import { renderIconToPngDataUrl } from './icons';

export interface ExportOptions {
  scope?: 'deck' | 'current-slide';
  activeSlideId?: string;
  /** Skip browser file download (used by automated tests to inspect generated buffer) */
  dryRun?: boolean;
}

export interface ExportResult {
  fileName: string;
  slideCount: number;
  bytes?: ArrayBuffer | Uint8Array;
}

function stripHash(hex: string): string {
  return hex.replace(/^#/, '').toUpperCase();
}

function sanitizeFileName(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${base || 'bao-cao-mo-dun'}.pptx`;
}

function fontPtsForText(mode: TextComponent['fontSize'], isBullet: boolean): number {
  if (mode === 'lg') return isBullet ? 13 : 13.5;
  if (mode === 'sm') return isBullet ? 9.5 : 10;
  return isBullet ? 11 : 11.5;
}

function estimateRenderHeight(component: SlideComponent, w: number, remainingH: number): number {
  const charsPerLine = Math.max(18, Math.floor((w - 0.3) / 0.088));
  switch (component.type) {
    case 'text': {
      if (component.mode === 'paragraph') {
        const lines = Math.max(1, Math.ceil(component.content.length / charsPerLine));
        return Math.min(remainingH, Math.max(0.45, lines * 0.24 + 0.14));
      }
      const totalLines = component.bullets.reduce(
        (sum, b) => sum + Math.max(1, Math.ceil(b.length / Math.max(14, charsPerLine - 3))),
        0
      );
      return Math.min(remainingH, Math.max(0.5, totalLines * 0.25 + component.bullets.length * 0.06 + 0.12));
    }
    case 'kpi':
      return Math.min(remainingH, component.trendText ? 1.05 : 0.85);
    case 'chart':
      return Math.min(remainingH, Math.max(0.45, 2.55));
    case 'table':
      return Math.max(0.85, Math.min(remainingH, (component.rows.length + 1) * 0.34 + 0.12));
    case 'image':
      return Math.min(remainingH, Math.max(0.35, component.caption ? 2.1 : 1.8));
    case 'icon-label': {
      const descLines = Math.max(1, Math.ceil(component.description.length / Math.max(14, charsPerLine - 6)));
      return Math.min(remainingH, Math.max(0.68, 0.34 + descLines * 0.21));
    }
    case 'big-icon': {
      const iconH = component.size === 'sm' ? 0.44 : component.size === 'md' ? 0.62 : 0.82;
      const isRight = component.captionPosition === 'right';
      const isBullets = component.captionMode === 'bullets';
      const bulletCount = (component.captionBullets ?? []).filter((b) => b.trim()).length;
      if (!component.showCaption) {
        return Math.min(remainingH, iconH + 0.08);
      }
      if (isRight) {
        const textH = isBullets
          ? Math.max(0.45, bulletCount * 0.24 + 0.1)
          : Math.max(0.32, Math.ceil(component.caption.length / Math.max(12, charsPerLine - 8)) * 0.22 + 0.08);
        return Math.min(remainingH, Math.max(iconH, textH) + 0.08);
      }
      const capH = isBullets
        ? Math.max(0.3, bulletCount * 0.22 + 0.08)
        : component.caption.trim()
          ? 0.34
          : 0.1;
      return Math.min(remainingH, iconH + capH);
    }
    case 'callout': {
      const lines = Math.max(1, Math.ceil(component.text.length / Math.max(16, charsPerLine - 4)));
      return Math.min(remainingH, Math.max(0.55, 0.32 + lines * 0.22));
    }
    case 'progress-bar':
      return Math.min(remainingH, Math.max(0.45, component.items.length * 0.42 + 0.08));
    case 'badges':
      return Math.min(remainingH, Math.max(0.32, Math.ceil(component.items.length / 3) * 0.32));
    case 'divider':
      return component.direction === 'vertical'
        ? remainingH
        : Math.min(remainingH, component.label?.trim() ? 0.28 : 0.18);
    case 'diagram':
      return remainingH;
    case 'spacer': {
      const hIn =
        typeof component.customHeightIn === 'number' &&
        Number.isFinite(component.customHeightIn) &&
        component.customHeightIn > 0
          ? component.customHeightIn
          : component.size === 'sm'
            ? 0.15
            : component.size === 'lg'
              ? 0.5
              : component.size === 'xl'
                ? 0.8
                : 0.3;
      return Math.min(remainingH, hIn);
    }
    case 'timeline':
      return Math.min(
        remainingH,
        (component.direction ?? 'horizontal') === 'vertical'
          ? Math.max(0.75, component.items.length * 0.52)
          : 1.15
      );
    case 'key-value':
      return Math.min(remainingH, Math.max(0.55, component.items.length * 0.34 + 0.08));
  }
}

function parseBoldRuns(
  raw: string,
  baseOptions: Record<string, unknown>
): PptxGenJS.TextProps[] {
  const segments = parseRichText(raw);
  if (segments.length === 0) return [{ text: raw, options: baseOptions }];
  return segments.map((seg) => ({
    text: seg.text,
    options: {
      ...baseOptions,
      ...(seg.bold ? { bold: true } : {}),
      ...(seg.italic ? { italic: true } : {}),
      ...(seg.highlight ? { highlight: 'FEF08A' } : {}),
    },
  }));
}

function addTextComponent(
  slide: PptxGenJS.Slide,
  cmp: TextComponent,
  x: number,
  y: number,
  w: number,
  h: number,
  brandKit: BrandKit
): void {
  const isList = cmp.mode === 'bullets' || cmp.mode === 'numbered';
  const fontSize = fontPtsForText(cmp.fontSize, isList);
  if (isList) {
    const items = cmp.bullets.filter((b) => b.trim().length > 0);
    if (items.length === 0) return;
    const runs: PptxGenJS.TextProps[] = [];
    items.forEach((line, itemIdx) => {
      const baseOpts: Record<string, unknown> = {
        color: stripHash(brandKit.colors.text),
        fontFace: brandKit.fonts.body,
        fontSize,
        paraSpaceAfter: 4,
      };
      const lineRuns = parseBoldRuns(line, baseOpts);
      lineRuns[0] = {
        ...lineRuns[0],
        options: {
          ...lineRuns[0].options,
          bullet: cmp.mode === 'numbered' ? { type: 'number' } : { code: '2022' },
        },
      };
      lineRuns[lineRuns.length - 1] = {
        ...lineRuns[lineRuns.length - 1],
        options: {
          ...lineRuns[lineRuns.length - 1].options,
          breakLine: itemIdx < items.length - 1,
        },
      };
      runs.push(...lineRuns);
    });
    slide.addText(runs, {
      x,
      y,
      w,
      h,
      valign: 'top',
      margin: [2, 2, 2, 2],
      lineSpacingMultiple: 1.15,
    });
  } else {
    if (!cmp.content.trim()) return;
    const baseOpts: Record<string, unknown> = {
      fontFace: brandKit.fonts.body,
      fontSize,
      color: stripHash(brandKit.colors.text),
    };
    slide.addText(parseBoldRuns(cmp.content, baseOpts), {
      x,
      y,
      w,
      h,
      fontFace: brandKit.fonts.body,
      fontSize,
      color: stripHash(brandKit.colors.text),
      valign: 'top',
      margin: [2, 2, 2, 2],
      lineSpacingMultiple: 1.2,
    });
  }
}

function addKpiComponent(
  slide: PptxGenJS.Slide,
  cmp: KpiComponent,
  x: number,
  y: number,
  w: number,
  h: number,
  brandKit: BrandKit
): void {
  const bg = stripHash(brandKit.colors.background);
  const border = stripHash(brandKit.colors.border);

  slide.addShape('roundRect', {
    x,
    y,
    w,
    h,
    fill: { color: bg },
    line: { color: border, width: 0.75 },
    rectRadius: 0.08,
  });

  const align = cmp.align ?? 'left';
  const isCentered = align === 'center';
  const textX = isCentered ? x + 0.1 : x + 0.16;
  const textW = isCentered ? w - 0.2 : w - 0.24;

  // Accent bar: left vertical bar normally, subtle top horizontal bar when centered
  if (isCentered) {
    slide.addShape('rect', {
      x: x + w * 0.25,
      y,
      w: w * 0.5,
      h: 0.045,
      fill: { color: stripHash(brandKit.colors.accent) },
      line: { type: 'none' },
    });
  } else {
    slide.addShape('rect', {
      x,
      y: y + 0.08,
      w: 0.06,
      h: Math.max(0.2, h - 0.16),
      fill: { color: stripHash(brandKit.colors.accent) },
      line: { type: 'none' },
    });
  }

  const valueText = cmp.unit ? `${cmp.value} ${cmp.unit}` : cmp.value;
  slide.addText(
    [
      {
        text: cmp.value,
        options: {
          fontSize: 22,
          bold: true,
          color: stripHash(brandKit.colors.primary),
          fontFace: brandKit.fonts.heading,
        },
      },
      ...(cmp.unit
        ? [
            {
              text: ` ${cmp.unit}`,
              options: {
                fontSize: 11,
                bold: false,
                color: stripHash(brandKit.colors.mutedText),
                fontFace: brandKit.fonts.body,
              },
            },
          ]
        : []),
    ],
    {
      x: textX,
      y: y + 0.06,
      w: textW,
      h: 0.42,
      align,
      valign: 'middle',
      margin: [0, 0, 0, 0],
      fit: 'shrink',
    }
  );
  void valueText;

  slide.addText(cmp.label, {
    x: textX,
    y: y + 0.46,
    w: textW,
    h: 0.24,
    fontFace: brandKit.fonts.body,
    fontSize: 9.5,
    color: stripHash(brandKit.colors.text),
    align,
    valign: 'top',
    margin: [0, 0, 0, 0],
  });

  if (cmp.showTrend !== false && cmp.trendText) {
    const trendColor =
      cmp.trend === 'up'
        ? '059669'
        : cmp.trend === 'down'
          ? 'DC2626'
          : stripHash(brandKit.colors.mutedText);
    const arrow = cmp.trend === 'up' ? '▲ ' : cmp.trend === 'down' ? '▼ ' : '• ';
    slide.addText(`${arrow}${cmp.trendText}`, {
      x: textX,
      y: y + 0.72,
      w: textW,
      h: 0.22,
      fontFace: brandKit.fonts.body,
      fontSize: 8.5,
      bold: true,
      color: trendColor,
      align,
      valign: 'top',
      margin: [0, 0, 0, 0],
    });
  }
}

function addChartComponent(
  pres: PptxGenJS,
  slide: PptxGenJS.Slide,
  cmp: ChartComponent,
  x: number,
  y: number,
  w: number,
  h: number,
  brandKit: BrandKit
): void {
  const chartColors = [
    stripHash(brandKit.colors.primary),
    stripHash(brandKit.colors.accent),
    stripHash(brandKit.colors.secondary),
    '64748B',
    'D97706',
  ];

  const chartTypeMap: Record<ChartComponent['chartType'], PptxGenJS.CHART_NAME> = {
    bar: pres.ChartType.bar,
    hbar: pres.ChartType.bar,
    line: pres.ChartType.line,
    pie: pres.ChartType.pie,
    donut: pres.ChartType.doughnut,
  };

  const isRadial = cmp.chartType === 'pie' || cmp.chartType === 'donut';
  const dataSeries = isRadial
    ? [
        {
          name: cmp.series[0]?.name || 'Dữ liệu',
          labels: cmp.labels,
          values: cmp.series[0]?.values ?? [],
        },
      ]
    : cmp.series.map((s) => ({
        name: s.name,
        labels: cmp.labels,
        values: s.values,
      }));

  if (dataSeries.length === 0 || cmp.labels.length === 0) return;

  slide.addChart(chartTypeMap[cmp.chartType], dataSeries, {
    x,
    y,
    w,
    h,
    barDir: cmp.chartType === 'hbar' ? 'bar' : 'col',
    holeSize: cmp.chartType === 'donut' ? 58 : undefined,
    showTitle: Boolean(cmp.title?.trim()),
    title: cmp.title?.trim() || '',
    titleFontFace: brandKit.fonts.heading,
    titleFontSize: 10,
    titleColor: stripHash(brandKit.colors.primary),
    showLegend: cmp.showLegend,
    legendPos: 'b',
    legendFontFace: brandKit.fonts.body,
    legendFontSize: 8.5,
    legendColor: stripHash(brandKit.colors.mutedText),
    showValue: cmp.showValues,
    dataLabelFontFace: brandKit.fonts.body,
    dataLabelFontSize: 8,
    dataLabelColor: stripHash(brandKit.colors.text),
    chartColors,
    catAxisLabelFontFace: brandKit.fonts.body,
    catAxisLabelFontSize: 8.5,
    catAxisLabelColor: stripHash(brandKit.colors.mutedText),
    valAxisLabelFontFace: brandKit.fonts.body,
    valAxisLabelFontSize: 8,
    valAxisLabelColor: stripHash(brandKit.colors.mutedText),
    valGridLine: { color: 'E2E8F0', size: 0.5 },
    catGridLine: { style: 'none' },
    lineSmooth: false,
    showPercent: isRadial && cmp.showValues,
  });

  // Optional native center callout text inside donut chart
  if (cmp.chartType === 'donut' && cmp.centerText?.trim()) {
    const titleOffset = cmp.title?.trim() ? 0.22 : 0;
    const legendOffset = cmp.showLegend ? 0.28 : 0;
    slide.addText(cmp.centerText, {
      x: x + w * 0.25,
      y: y + titleOffset + (h - titleOffset - legendOffset) * 0.36,
      w: w * 0.5,
      h: 0.32,
      fontFace: brandKit.fonts.heading,
      fontSize: 11,
      bold: true,
      color: stripHash(brandKit.colors.primary),
      align: 'center',
      valign: 'middle',
      margin: [0, 0, 0, 0],
    });
  }
}

function blendHexWithWhite(hex: string, weight: number): string {
  const clean = stripHash(hex);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const mix = (c: number) =>
    Math.round(c * weight + 255 * (1 - weight))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `${mix(r)}${mix(g)}${mix(b)}`;
}

function addTableComponent(
  slide: PptxGenJS.Slide,
  cmp: TableComponent,
  x: number,
  y: number,
  w: number,
  h: number,
  brandKit: BrandKit
): void {
  if (cmp.headers.length === 0) return;

  const zebra = cmp.zebra !== false;
  const hideV = cmp.hideVerticalBorders === true;
  const getColAlign = (ci: number): TextAlign =>
    cmp.columnAligns?.[ci] ?? (ci === 0 ? 'left' : 'right');
  const hBorder: PptxGenJS.BorderProps = { pt: 0.5, color: stripHash(brandKit.colors.border) };
  const noBorder: PptxGenJS.BorderProps = { type: 'none' };
  const cellBorder = (colIdx: number): [
    PptxGenJS.BorderProps,
    PptxGenJS.BorderProps,
    PptxGenJS.BorderProps,
    PptxGenJS.BorderProps,
  ] => [
    hBorder,
    hideV ? noBorder : hBorder,
    hBorder,
    hideV && colIdx > 0 ? noBorder : hideV ? noBorder : hBorder,
  ];
  const highlightFill = blendHexWithWhite(brandKit.colors.accent, 0.16);

  const headerRow: PptxGenJS.TableCell[] = cmp.headers.map((header, colIdx) => ({
    text: header,
    options: {
      fill: {
        color:
          cmp.highlightCol === colIdx
            ? stripHash(brandKit.colors.accent)
            : stripHash(brandKit.colors.primary),
      },
      color: 'FFFFFF',
      bold: true,
      fontFace: brandKit.fonts.heading,
      fontSize: 10.5,
      align: getColAlign(colIdx),
      valign: 'middle',
      border: cellBorder(colIdx),
    },
  }));

  const bodyRows: PptxGenJS.TableCell[][] = cmp.rows.map((row, rowIdx) => {
    const isHlRow = cmp.highlightRow === rowIdx;
    return cmp.headers.map((_, colIdx) => {
      const isHlCol = cmp.highlightCol === colIdx;
      const isHl = isHlRow || isHlCol;
      const fill = isHl
        ? highlightFill
        : zebra && rowIdx % 2 === 1
          ? stripHash(brandKit.colors.surface)
          : stripHash(brandKit.colors.background);
      return {
        text: row[colIdx] ?? '',
        options: {
          fill: { color: fill },
          color: isHl ? stripHash(brandKit.colors.primary) : stripHash(brandKit.colors.text),
          bold: isHl,
          fontFace: isHl ? brandKit.fonts.heading : brandKit.fonts.body,
          fontSize: 9.5,
          align: getColAlign(colIdx),
          valign: 'middle',
          border: cellBorder(colIdx),
        },
      };
    });
  });

  const colW =
    cmp.columnWeights && cmp.columnWeights.length > 0
      ? computeColumnWidths(w, cmp.headers.length, cmp.columnWeights)
      : undefined;

  slide.addTable([headerRow, ...bodyRows], {
    x,
    y,
    w,
    h,
    ...(colW ? { colW } : {}),
    rowH: Math.max(0.28, Math.min(0.4, h / (cmp.rows.length + 1))),
    margin: [3, 5, 3, 5],
    autoPage: false,
  });
}

function addImageComponent(
  slide: PptxGenJS.Slide,
  cmp: ImageComponent,
  x: number,
  y: number,
  w: number,
  h: number,
  brandKit: BrandKit
): void {
  if (!cmp.dataUrl) return;
  const captionH = cmp.caption?.trim() ? 0.24 : 0;
  const imgH = Math.max(0.25, h - captionH);

  slide.addImage({
    data: cmp.dataUrl,
    x,
    y,
    w,
    h: imgH,
    sizing: {
      type: cmp.fit === 'cover' ? 'cover' : 'contain',
      w,
      h: imgH,
    },
  });

  if (cmp.caption?.trim()) {
    slide.addText(cmp.caption, {
      x,
      y: y + imgH + 0.03,
      w,
      h: 0.22,
      fontFace: brandKit.fonts.body,
      fontSize: 8,
      italic: true,
      color: stripHash(brandKit.colors.mutedText),
      align: 'center',
      margin: [0, 0, 0, 0],
    });
  }
}

async function addIconLabelComponent(
  slide: PptxGenJS.Slide,
  cmp: IconLabelComponent,
  x: number,
  y: number,
  w: number,
  h: number,
  brandKit: BrandKit
): Promise<void> {
  const showIcon = cmp.showIcon !== false;
  const align = cmp.align ?? 'left';
  const isCentered = align === 'center';
  const isRight = align === 'right';
  const iconBoxSize = 0.38;

  if (isCentered) {
    let textY = y;
    if (showIcon) {
      const boxX = x + (w - iconBoxSize) / 2;
      slide.addShape('roundRect', {
        x: boxX,
        y: y + 0.02,
        w: iconBoxSize,
        h: iconBoxSize,
        fill: { color: stripHash(brandKit.colors.surface) },
        line: { color: stripHash(brandKit.colors.border), width: 0.5 },
        rectRadius: 0.08,
      });
      const pngData = await renderIconToPngDataUrl(cmp.iconName, brandKit.colors.primary, 96);
      if (pngData) {
        slide.addImage({
          data: pngData,
          x: boxX + 0.08,
          y: y + 0.1,
          w: 0.22,
          h: 0.22,
        });
      }
      textY = y + iconBoxSize + 0.08;
    }

    slide.addText(cmp.title, {
      x,
      y: textY,
      w,
      h: 0.24,
      align: 'center',
      fontFace: brandKit.fonts.heading,
      fontSize: 10.5,
      bold: true,
      color: stripHash(brandKit.colors.primary),
      margin: [0, 0, 0, 0],
      valign: 'top',
    });

    if (cmp.description.trim()) {
      slide.addText(cmp.description, {
        x,
        y: textY + 0.24,
        w,
        h: Math.max(0.28, h - (textY - y) - 0.24),
        align: 'center',
        fontFace: brandKit.fonts.body,
        fontSize: 9.5,
        color: stripHash(brandKit.colors.text),
        margin: [0, 0, 0, 0],
        valign: 'top',
        lineSpacingMultiple: 1.15,
      });
    }
    return;
  }

  let textX = x;
  let textW = w;
  if (showIcon) {
    const boxX = isRight ? x + w - iconBoxSize : x;
    slide.addShape('roundRect', {
      x: boxX,
      y: y + 0.02,
      w: iconBoxSize,
      h: iconBoxSize,
      fill: { color: stripHash(brandKit.colors.surface) },
      line: { color: stripHash(brandKit.colors.border), width: 0.5 },
      rectRadius: 0.08,
    });
    const pngData = await renderIconToPngDataUrl(cmp.iconName, brandKit.colors.primary, 96);
    if (pngData) {
      slide.addImage({
        data: pngData,
        x: boxX + 0.08,
        y: y + 0.1,
        w: 0.22,
        h: 0.22,
      });
    }
    textX = isRight ? x : x + iconBoxSize + 0.12;
    textW = Math.max(0.6, w - iconBoxSize - 0.12);
  }

  slide.addText(cmp.title, {
    x: textX,
    y,
    w: textW,
    h: 0.24,
    align,
    fontFace: brandKit.fonts.heading,
    fontSize: 10.5,
    bold: true,
    color: stripHash(brandKit.colors.primary),
    margin: [0, 0, 0, 0],
    valign: 'top',
  });

  if (cmp.description.trim()) {
    slide.addText(cmp.description, {
      x: textX,
      y: y + 0.24,
      w: textW,
      h: Math.max(0.28, h - 0.24),
      align,
      fontFace: brandKit.fonts.body,
      fontSize: 9.5,
      color: stripHash(brandKit.colors.text),
      margin: [0, 0, 0, 0],
      valign: 'top',
      lineSpacingMultiple: 1.15,
    });
  }
}

async function addBigIconComponent(
  slide: PptxGenJS.Slide,
  cmp: BigIconComponent,
  x: number,
  y: number,
  w: number,
  h: number,
  brandKit: BrandKit,
  contentAlign: TextAlign = 'center'
): Promise<void> {
  const captionPos = cmp.captionPosition ?? 'bottom';
  const captionMode = cmp.captionMode ?? 'paragraph';
  const bullets = (cmp.captionBullets ?? []).filter((b) => b.trim().length > 0);
  const hasCaption =
    cmp.showCaption && (captionMode === 'bullets' ? bullets.length > 0 : Boolean(cmp.caption.trim()));
  const isRight = captionPos === 'right';
  const targetBox = cmp.size === 'sm' ? 0.38 : cmp.size === 'md' ? 0.56 : 0.76;

  if (isRight) {
    const boxSize = Math.min(targetBox, Math.max(0.35, Math.min(w * 0.42, h - 0.08)));
    const iconSize = boxSize * 0.58;
    const boxX = x;
    const boxY = y + Math.max(0, (h - boxSize) / 2);

    slide.addShape('roundRect', {
      x: boxX,
      y: boxY,
      w: boxSize,
      h: boxSize,
      fill: { color: stripHash(brandKit.colors.surface) },
      line: { color: stripHash(brandKit.colors.border), width: 0.75 },
      rectRadius: 0.12,
    });

    const pngData = await renderIconToPngDataUrl(cmp.iconName, brandKit.colors.primary, 160);
    if (pngData) {
      slide.addImage({
        data: pngData,
        x: boxX + (boxSize - iconSize) / 2,
        y: boxY + (boxSize - iconSize) / 2,
        w: iconSize,
        h: iconSize,
      });
    }

    if (hasCaption) {
      const textX = boxX + boxSize + 0.16;
      const textW = Math.max(0.5, w - boxSize - 0.16);
      if (captionMode === 'bullets') {
        const runs = bullets.map((b, i) => ({
          text: b,
          options: {
            bullet: true,
            breakLine: i < bullets.length - 1,
            fontSize: 9.5,
            color: stripHash(brandKit.colors.text),
            fontFace: brandKit.fonts.body,
          },
        }));
        slide.addText(runs, {
          x: textX,
          y,
          w: textW,
          h,
          align: 'left',
          valign: 'middle',
          margin: [0, 0, 0, 0],
          lineSpacingMultiple: 1.15,
        });
      } else {
        slide.addText(cmp.caption, {
          x: textX,
          y,
          w: textW,
          h,
          fontFace: brandKit.fonts.body,
          fontSize: 9.5,
          bold: false,
          color: stripHash(brandKit.colors.text),
          align: 'left',
          valign: 'middle',
          margin: [0, 0, 0, 0],
          lineSpacingMultiple: 1.15,
        });
      }
    }
    return;
  }

  const capReserve = hasCaption
    ? captionMode === 'bullets'
      ? Math.max(0.32, bullets.length * 0.22 + 0.08)
      : 0.3
    : 0;
  const maxBox = Math.max(0.35, Math.min(w, h - capReserve));
  const boxSize = Math.min(targetBox, maxBox);
  const iconSize = boxSize * 0.58;
  const boxX =
    contentAlign === 'left'
      ? x
      : contentAlign === 'right'
        ? x + w - boxSize
        : x + (w - boxSize) / 2;
  const boxY = y + Math.max(0, (h - capReserve - boxSize) / 2);

  slide.addShape('roundRect', {
    x: boxX,
    y: boxY,
    w: boxSize,
    h: boxSize,
    fill: { color: stripHash(brandKit.colors.surface) },
    line: { color: stripHash(brandKit.colors.border), width: 0.75 },
    rectRadius: 0.12,
  });

  const pngData = await renderIconToPngDataUrl(cmp.iconName, brandKit.colors.primary, 160);
  if (pngData) {
    slide.addImage({
      data: pngData,
      x: boxX + (boxSize - iconSize) / 2,
      y: boxY + (boxSize - iconSize) / 2,
      w: iconSize,
      h: iconSize,
    });
  }

  if (hasCaption) {
    if (captionMode === 'bullets') {
      const runs = bullets.map((b, i) => ({
        text: b,
        options: {
          bullet: true,
          breakLine: i < bullets.length - 1,
          fontSize: 9.5,
          color: stripHash(brandKit.colors.text),
          fontFace: brandKit.fonts.body,
        },
      }));
      slide.addText(runs, {
        x,
        y: boxY + boxSize + 0.06,
        w,
        h: Math.max(0.28, capReserve),
        align: 'left',
        valign: 'top',
        margin: [0, 0, 0, 0],
        lineSpacingMultiple: 1.15,
      });
    } else {
      slide.addText(cmp.caption, {
        x,
        y: boxY + boxSize + 0.05,
        w,
        h: 0.28,
        fontFace: brandKit.fonts.body,
        fontSize: 9.5,
        bold: false,
        color: stripHash(brandKit.colors.text),
        align: contentAlign,
        valign: 'top',
        margin: [0, 0, 0, 0],
      });
    }
  }
}

async function addCalloutComponent(
  slide: PptxGenJS.Slide,
  cmp: CalloutComponent,
  x: number,
  y: number,
  w: number,
  h: number,
  brandKit: BrandKit
): Promise<void> {
  const toneMap = {
    info: { bg: 'EFF6FF', accent: stripHash(brandKit.colors.primary), label: stripHash(brandKit.colors.primary), defaultIcon: 'info' },
    success: { bg: 'ECFDF5', accent: '059669', label: '065F46', defaultIcon: 'check-circle' },
    warning: { bg: 'FFFBEB', accent: 'D97706', label: '92400E', defaultIcon: 'alert-triangle' },
    danger: { bg: 'FEF2F2', accent: 'DC2626', label: '991B1B', defaultIcon: 'shield-check' },
  }[cmp.tone];

  slide.addShape('roundRect', {
    x,
    y,
    w,
    h,
    fill: { color: toneMap.bg },
    line: { type: 'none' },
    rectRadius: 0.05,
  });
  slide.addShape('rect', {
    x,
    y,
    w: 0.06,
    h,
    fill: { color: toneMap.accent },
    line: { type: 'none' },
  });

  const contentX = x + 0.14;
  const contentW = Math.max(0.5, w - 0.22);
  let hasHeaderRow = false;
  let labelX = contentX;
  let labelW = contentW;

  if (cmp.showIcon) {
    const iconData = await renderIconToPngDataUrl(
      cmp.iconName || toneMap.defaultIcon,
      `#${toneMap.accent}`,
      96
    );
    if (iconData) {
      hasHeaderRow = true;
      slide.addImage({
        data: iconData,
        x: contentX,
        y: y + 0.065,
        w: 0.16,
        h: 0.16,
      });
      labelX = contentX + 0.22;
      labelW = Math.max(0.3, contentW - 0.22);
    }
  }

  if (cmp.label.trim()) {
    hasHeaderRow = true;
    slide.addText(cmp.label.toUpperCase(), {
      x: labelX,
      y: y + 0.06,
      w: labelW,
      h: 0.18,
      fontFace: brandKit.fonts.heading,
      fontSize: 10.5,
      bold: true,
      color: toneMap.label,
      align: 'left',
      valign: 'middle',
      margin: [0, 0, 0, 0],
    });
  }
  const bodyOpts: Record<string, unknown> = {
    fontFace: brandKit.fonts.body,
    fontSize: 9.5,
    color: stripHash(brandKit.colors.text),
  };
  slide.addText(parseBoldRuns(cmp.text, bodyOpts), {
    x: contentX,
    y: y + (hasHeaderRow ? 0.25 : 0.08),
    w: contentW,
    h: Math.max(0.2, h - (hasHeaderRow ? 0.3 : 0.14)),
    align: 'left',
    valign: 'top',
    margin: [0, 0, 0, 0],
    lineSpacingMultiple: 1.15,
  });
}

function addProgressBarComponent(
  slide: PptxGenJS.Slide,
  cmp: ProgressBarComponent,
  x: number,
  y: number,
  w: number,
  brandKit: BrandKit
): void {
  const barColor =
    cmp.tone === 'primary'
      ? stripHash(brandKit.colors.primary)
      : cmp.tone === 'success'
        ? '059669'
        : cmp.tone === 'warning'
          ? 'D97706'
          : stripHash(brandKit.colors.accent);

  cmp.items.forEach((item, idx) => {
    const rowY = y + idx * 0.42;
    const max = item.max && item.max > 0 ? item.max : 100;
    const pct = Math.max(0, Math.min(1, item.value / max));
    const rightText = item.displayText?.trim() || `${Math.round(pct * 100)}%`;

    slide.addText(item.label, {
      x,
      y: rowY,
      w: w * 0.72,
      h: 0.2,
      fontFace: brandKit.fonts.body,
      fontSize: 9,
      color: stripHash(brandKit.colors.text),
      margin: [0, 0, 0, 0],
    });
    slide.addText(rightText, {
      x: x + w * 0.72,
      y: rowY,
      w: w * 0.28,
      h: 0.2,
      fontFace: brandKit.fonts.heading,
      fontSize: 9,
      bold: true,
      color: stripHash(brandKit.colors.primary),
      align: 'right',
      margin: [0, 0, 0, 0],
    });
    // Track
    slide.addShape('roundRect', {
      x,
      y: rowY + 0.22,
      w,
      h: 0.09,
      fill: { color: 'E2E8F0' },
      line: { type: 'none' },
      rectRadius: 0.05,
    });
    // Fill
    if (pct > 0.01) {
      slide.addShape('roundRect', {
        x,
        y: rowY + 0.22,
        w: Math.max(0.08, w * pct),
        h: 0.09,
        fill: { color: barColor },
        line: { type: 'none' },
        rectRadius: 0.05,
      });
    }
  });
}

function addBadgesComponent(
  slide: PptxGenJS.Slide,
  cmp: BadgesComponent,
  x: number,
  y: number,
  w: number,
  brandKit: BrandKit
): void {
  const palette = {
    neutral: { bg: 'F1F5F9', fg: '334155', bd: 'CBD5E1' },
    primary: { bg: 'E0F2FE', fg: stripHash(brandKit.colors.primary), bd: 'BAE6FD' },
    success: { bg: 'DCFCE7', fg: '166534', bd: '86EFAC' },
    warning: { bg: 'FEF3C7', fg: '92400E', bd: 'FCD34D' },
    danger: { bg: 'FEE2E2', fg: '991B1B', bd: 'FCA5A5' },
  };
  let cursorX = x;
  let cursorY = y;
  const badgeH = 0.25;

  for (const item of cmp.items) {
    const bw = Math.min(w, Math.max(0.75, item.text.length * 0.082 + 0.28));
    if (cursorX + bw > x + w && cursorX > x) {
      cursorX = x;
      cursorY += badgeH + 0.06;
    }
    const colors = palette[item.tone] ?? palette.neutral;
    slide.addShape('roundRect', {
      x: cursorX,
      y: cursorY,
      w: bw,
      h: badgeH,
      fill: { color: colors.bg },
      line: { color: colors.bd, width: 0.5 },
      rectRadius: 0.12,
    });
    slide.addText(item.text, {
      x: cursorX,
      y: cursorY,
      w: bw,
      h: badgeH,
      fontFace: brandKit.fonts.heading,
      fontSize: 9.5,
      bold: true,
      color: colors.fg,
      align: 'center',
      valign: 'middle',
      margin: [0, 0, 0, 0],
    });
    cursorX += bw + 0.08;
  }
}

function addDividerComponent(
  slide: PptxGenJS.Slide,
  cmp: DividerComponent,
  x: number,
  y: number,
  w: number,
  h: number,
  brandKit: BrandKit
): void {
  if (cmp.direction === 'vertical') {
    const midX = x + w / 2 - 0.008;
    slide.addShape('rect', {
      x: midX,
      y,
      w: 0.016,
      h: Math.max(0.25, h),
      fill: { color: stripHash(brandKit.colors.border) },
      line: { type: 'none' },
    });
    return;
  }
  const midY = y + 0.12;
  const hasLabel = Boolean(cmp.label?.trim());
  if (!hasLabel) {
    slide.addShape('rect', {
      x,
      y: midY,
      w,
      h: 0.015,
      fill: { color: stripHash(brandKit.colors.border) },
      line: { type: 'none' },
    });
    return;
  }

  const labelW = Math.min(w * 0.65, cmp.label!.trim().length * 0.085 + 0.18);
  if (cmp.align === 'center') {
    const lineW = Math.max(0.1, (w - labelW) / 2 - 0.08);
    slide.addShape('rect', {
      x,
      y: midY,
      w: lineW,
      h: 0.015,
      fill: { color: stripHash(brandKit.colors.border) },
      line: { type: 'none' },
    });
    slide.addText(cmp.label!.toUpperCase(), {
      x: x + (w - labelW) / 2,
      y,
      w: labelW,
      h: 0.24,
      fontFace: brandKit.fonts.heading,
      fontSize: 9.5,
      bold: true,
      color: stripHash(brandKit.colors.mutedText),
      align: 'center',
      valign: 'middle',
      margin: [0, 0, 0, 0],
    });
    slide.addShape('rect', {
      x: x + w - lineW,
      y: midY,
      w: lineW,
      h: 0.015,
      fill: { color: stripHash(brandKit.colors.border) },
      line: { type: 'none' },
    });
  } else {
    slide.addText(cmp.label!.toUpperCase(), {
      x,
      y,
      w: labelW,
      h: 0.24,
      fontFace: brandKit.fonts.heading,
      fontSize: 9.5,
      bold: true,
      color: stripHash(brandKit.colors.mutedText),
      align: 'left',
      valign: 'middle',
      margin: [0, 0, 0, 0],
    });
    const lineX = x + labelW + 0.08;
    const lineW = Math.max(0.1, x + w - lineX);
    slide.addShape('rect', {
      x: lineX,
      y: midY,
      w: lineW,
      h: 0.015,
      fill: { color: stripHash(brandKit.colors.border) },
      line: { type: 'none' },
    });
  }
}

function addDiagramComponent(
  pres: PptxGenJS,
  slide: PptxGenJS.Slide,
  cmp: DiagramComponent,
  x: number,
  y: number,
  w: number,
  h: number,
  brandKit: BrandKit
): void {
  const palette = [
    stripHash(brandKit.colors.primary),
    stripHash(brandKit.colors.accent),
    stripHash(brandKit.colors.secondary),
  ];
  const pick = (i: number) => palette[i % palette.length];
  const isHierarchy = cmp.diagramType === 'hierarchy';
  const n = Math.max(
    isHierarchy ? 2 : 3,
    Math.min(isHierarchy ? 5 : 6, cmp.count ?? (isHierarchy ? 3 : 4))
  );
  const borderCol = stripHash(brandKit.colors.border);
  const surfaceCol = stripHash(brandKit.colors.surface);

  if (cmp.diagramType === 'list') {
    const gap = Math.min(0.14, h * 0.06);
    const barH = Math.max(0.18, (h - gap * (n - 1)) / n);
    for (let i = 0; i < n; i++) {
      const ry = y + i * (barH + gap);
      slide.addShape('roundRect', {
        x,
        y: ry,
        w,
        h: barH,
        rectRadius: 0.08,
        fill: { color: surfaceCol },
        line: { color: borderCol, width: 0.75 },
      });
      slide.addShape('roundRect', {
        x,
        y: ry,
        w: Math.min(0.32, w * 0.08),
        h: barH,
        rectRadius: 0.06,
        fill: { color: pick(i) },
        line: { type: 'none' },
      });
    }
    return;
  }

  if (cmp.diagramType === 'process') {
    const gap = Math.min(0.1, w * 0.02);
    const stepW = Math.max(0.3, (w - gap * (n - 1)) / n);
    const stepH = Math.min(h, Math.max(0.45, h * 0.85));
    const sy = y + (h - stepH) / 2;
    for (let i = 0; i < n; i++) {
      slide.addShape(i === 0 ? 'homePlate' : 'chevron', {
        x: x + i * (stepW + gap),
        y: sy,
        w: stepW,
        h: stepH,
        fill: { color: pick(i) },
        line: { type: 'none' },
      });
    }
    return;
  }

  if (cmp.diagramType === 'cycle') {
    const size = Math.max(0.6, Math.min(w, h));
    const cx = x + w / 2;
    const cy = y + h / 2;
    const ringR = size * 0.34;
    const nodeD = Math.max(0.24, Math.min(size * 0.24, (ringR * 2 * Math.PI) / (n * 1.9)));
    slide.addShape('ellipse', {
      x: cx - ringR,
      y: cy - ringR,
      w: ringR * 2,
      h: ringR * 2,
      fill: { type: 'none' },
      line: { color: borderCol, width: 1.75 },
    });
    for (let i = 0; i < n; i++) {
      const angle = (i * 2 * Math.PI) / n - Math.PI / 2;
      const nx = cx + ringR * Math.cos(angle);
      const ny = cy + ringR * Math.sin(angle);
      slide.addShape('ellipse', {
        x: nx - nodeD / 2,
        y: ny - nodeD / 2,
        w: nodeD,
        h: nodeD,
        fill: { color: pick(i) },
        line: { color: stripHash(brandKit.colors.background), width: 1.5 },
      });
    }
    return;
  }

  if (cmp.diagramType === 'hierarchy') {
    const gap = Math.min(0.18, w * 0.035);
    const childW = Math.max(0.35, (w - gap * (n - 1)) / n);
    const nodeH = Math.min(h * 0.32, 0.72);
    const topY = y + h * 0.04;
    const busY = y + h * 0.48;
    const childY = y + h - nodeH - h * 0.04;
    const rootW = Math.min(w * 0.38, Math.max(childW * 1.15, 1.0));
    const rootX = x + (w - rootW) / 2;

    slide.addShape('rect', {
      x: x + w / 2 - 0.015,
      y: topY + nodeH,
      w: 0.03,
      h: Math.max(0.05, busY - (topY + nodeH)),
      fill: { color: borderCol },
      line: { type: 'none' },
    });
    const firstCx = x + childW / 2;
    const lastCx = x + (n - 1) * (childW + gap) + childW / 2;
    slide.addShape('rect', {
      x: firstCx,
      y: busY - 0.015,
      w: Math.max(0.05, lastCx - firstCx),
      h: 0.03,
      fill: { color: borderCol },
      line: { type: 'none' },
    });
    slide.addShape('roundRect', {
      x: rootX,
      y: topY,
      w: rootW,
      h: nodeH,
      rectRadius: 0.08,
      fill: { color: pick(0) },
      line: { type: 'none' },
    });
    for (let i = 0; i < n; i++) {
      const cx = x + i * (childW + gap);
      slide.addShape('rect', {
        x: cx + childW / 2 - 0.015,
        y: busY,
        w: 0.03,
        h: Math.max(0.05, childY - busY),
        fill: { color: borderCol },
        line: { type: 'none' },
      });
      slide.addShape('roundRect', {
        x: cx,
        y: childY,
        w: childW,
        h: nodeH,
        rectRadius: 0.08,
        fill: { color: pick(i + 1) },
        line: { type: 'none' },
      });
    }
    return;
  }

  if (cmp.diagramType === 'column-chart') {
    const baseHeights = [0.42, 0.72, 0.56, 0.92, 0.64, 0.8];
    const gap = Math.min(0.2, w * 0.04);
    const barW = Math.max(0.18, (w - gap * (n - 1) - 0.16) / n);
    const baseY = y + h - 0.08;
    const maxBarH = Math.max(0.3, h - 0.18);
    slide.addShape('rect', {
      x,
      y: baseY,
      w,
      h: 0.025,
      fill: { color: borderCol },
      line: { type: 'none' },
    });
    for (let i = 0; i < n; i++) {
      const bh = maxBarH * baseHeights[i % baseHeights.length];
      slide.addShape('roundRect', {
        x: x + 0.08 + i * (barW + gap),
        y: baseY - bh,
        w: barW,
        h: bh,
        rectRadius: 0.04,
        fill: { color: pick(i) },
        line: { type: 'none' },
      });
    }
    return;
  }

  if (cmp.diagramType === 'bar-chart') {
    const baseWidths = [0.48, 0.84, 0.62, 0.96, 0.7, 0.55];
    const gap = Math.min(0.16, h * 0.06);
    const barH = Math.max(0.16, (h - gap * (n - 1) - 0.12) / n);
    const startX = x + 0.06;
    const maxBarW = Math.max(0.3, w - 0.14);
    slide.addShape('rect', {
      x: startX,
      y,
      w: 0.025,
      h,
      fill: { color: borderCol },
      line: { type: 'none' },
    });
    for (let i = 0; i < n; i++) {
      const bw = maxBarW * baseWidths[i % baseWidths.length];
      slide.addShape('roundRect', {
        x: startX,
        y: y + 0.06 + i * (barH + gap),
        w: bw,
        h: barH,
        rectRadius: 0.04,
        fill: { color: pick(i) },
        line: { type: 'none' },
      });
    }
    return;
  }

  if (cmp.diagramType === 'pie-chart') {
    const baseWeights = [34, 24, 18, 12, 7, 5];
    const values = Array.from({ length: n }, (_, i) => baseWeights[i % baseWeights.length]);
    const labels = Array.from({ length: n }, (_, i) => String(i + 1));
    const chartColors = Array.from({ length: n }, (_, i) => pick(i));
    const size = Math.max(0.6, Math.min(w, h));
    slide.addChart(
      pres.ChartType.pie,
      [{ name: 'Pie', labels, values }],
      {
        x: x + (w - size) / 2,
        y: y + (h - size) / 2,
        w: size,
        h: size,
        chartColors,
        showTitle: false,
        showLegend: false,
        showValue: false,
        showPercent: false,
        showLabel: false,
      }
    );
    return;
  }

  // Pyramid (layered horizontal bars tapering from top to bottom)
  const gap = Math.min(0.07, h * 0.03);
  const layerH = Math.max(0.16, (h - gap * (n - 1)) / n);
  for (let i = 0; i < n; i++) {
    const frac = (i + 1) / n;
    const lw = Math.max(w * 0.2, w * frac);
    slide.addShape(i === 0 ? 'triangle' : 'trapezoid', {
      x: x + (w - lw) / 2,
      y: y + i * (layerH + gap),
      w: lw,
      h: layerH,
      fill: { color: pick(i) },
      line: { type: 'none' },
    });
  }
}

async function renderComponentsIntoRect(
  pres: PptxGenJS,
  slide: PptxGenJS.Slide,
  components: SlideComponent[],
  innerX: number,
  startY: number,
  innerW: number,
  bottomLimit: number,
  brandKit: BrandKit,
  contentAlign: TextAlign = 'left',
  contentVAlign: VerticalAlign = 'top'
): Promise<void> {
  const availH = Math.max(0, bottomLimit - startY);
  const gap = 0.1;
  const estHeights: number[] = [];
  let simY = startY;
  for (const cmp of components) {
    const rem = bottomLimit - simY;
    if (rem <= 0.18) break;
    const h = estimateRenderHeight(cmp, innerW, rem);
    estHeights.push(h);
    simY += h + gap;
  }
  const totalEstH =
    estHeights.reduce((sum, h) => sum + h, 0) + gap * Math.max(0, estHeights.length - 1);

  let cursorY = startY;
  if (contentVAlign === 'middle') {
    cursorY = startY + Math.max(0, (availH - totalEstH) / 2);
  } else if (contentVAlign === 'bottom') {
    cursorY = startY + Math.max(0, availH - totalEstH);
  }

  for (let i = 0; i < components.length; i++) {
    const cmp = components[i];
    const remainingH = bottomLimit - cursorY;
    if (remainingH <= 0.18) break;
    const cmpH =
      (cmp.type === 'image' || cmp.type === 'chart' || (cmp.type === 'divider' && cmp.direction === 'vertical')) &&
      components.length === 1
        ? remainingH
        : estimateRenderHeight(cmp, innerW, remainingH);

    switch (cmp.type) {
      case 'text':
        addTextComponent(slide, cmp, innerX, cursorY, innerW, cmpH, brandKit);
        break;
      case 'kpi':
        addKpiComponent(slide, cmp, innerX, cursorY, innerW, cmpH, brandKit);
        break;
      case 'chart':
        addChartComponent(pres, slide, cmp, innerX, cursorY, innerW, cmpH, brandKit);
        break;
      case 'table':
        addTableComponent(slide, cmp, innerX, cursorY, innerW, cmpH, brandKit);
        break;
      case 'image':
        addImageComponent(slide, cmp, innerX, cursorY, innerW, cmpH, brandKit);
        break;
      case 'icon-label':
        await addIconLabelComponent(slide, cmp, innerX, cursorY, innerW, cmpH, brandKit);
        break;
      case 'big-icon':
        await addBigIconComponent(
          slide,
          cmp,
          innerX,
          cursorY,
          innerW,
          cmpH,
          brandKit,
          contentAlign === 'left' ? 'center' : contentAlign
        );
        break;
      case 'callout':
        await addCalloutComponent(slide, cmp, innerX, cursorY, innerW, cmpH, brandKit);
        break;
      case 'progress-bar':
        addProgressBarComponent(slide, cmp, innerX, cursorY, innerW, brandKit);
        break;
      case 'badges':
        addBadgesComponent(slide, cmp, innerX, cursorY, innerW, brandKit);
        break;
      case 'divider':
        addDividerComponent(slide, cmp, innerX, cursorY, innerW, cmpH, brandKit);
        break;
      case 'timeline': {
        const tl = cmp as TimelineComponent;
        const items = tl.items;
        const showDate = tl.showDate !== false;
        if (items.length === 0) break;
        const dotColor = (status?: TimelineComponent['items'][number]['status']) =>
          status === 'done'
            ? '059669'
            : status === 'in-progress'
              ? stripHash(brandKit.colors.accent)
              : '94A3B8';
        if ((tl.direction ?? 'horizontal') === 'vertical') {
          const stepH = cmpH / items.length;
          if (items.length > 1) {
            slide.addShape('rect', {
              x: innerX + 0.1,
              y: cursorY + 0.15,
              w: 0.02,
              h: Math.max(0.2, cmpH - stepH * 0.6),
              fill: { color: stripHash(brandKit.colors.border) },
              line: { type: 'none' },
            });
          }
          items.forEach((item, idx) => {
            const sy = cursorY + idx * stepH;
            slide.addShape('ellipse', {
              x: innerX + 0.03,
              y: sy + 0.08,
              w: 0.16,
              h: 0.16,
              fill: { color: dotColor(item.status) },
              line: { color: 'FFFFFF', width: 1 },
            });
            const runs: PptxGenJS.TextProps[] = [];
            if (showDate && item.date.trim()) {
              runs.push({
                text: `${item.date.toUpperCase()}  `,
                options: {
                  fontSize: 10.5,
                  bold: true,
                  color: dotColor(item.status),
                  fontFace: brandKit.fonts.heading,
                },
              });
            }
            runs.push({
              text: item.title,
              options: {
                fontSize: 10.5,
                bold: true,
                color: stripHash(brandKit.colors.primary),
                fontFace: brandKit.fonts.heading,
              },
            });
            slide.addText(runs, {
              x: innerX + 0.28,
              y: sy + 0.03,
              w: Math.max(0.5, innerW - 0.3),
              h: 0.22,
              margin: [0, 0, 0, 0],
            });
            if (item.description?.trim()) {
              slide.addText(item.description, {
                x: innerX + 0.28,
                y: sy + 0.24,
                w: Math.max(0.5, innerW - 0.3),
                h: Math.max(0.2, stepH - 0.26),
                fontSize: 9.5,
                color: stripHash(brandKit.colors.mutedText),
                fontFace: brandKit.fonts.body,
                margin: [0, 0, 0, 0],
              });
            }
          });
        } else {
          const stepW = innerW / items.length;
          const dateOffset = showDate ? 0.19 : 0;
          if (items.length > 1) {
            slide.addShape('rect', {
              x: innerX + stepW / 2,
              y: cursorY + dateOffset + 0.08,
              w: Math.max(0.1, innerW - stepW),
              h: 0.025,
              fill: { color: stripHash(brandKit.colors.border) },
              line: { type: 'none' },
            });
          }
          items.forEach((item, idx) => {
            const sx = innerX + idx * stepW;
            if (showDate) {
              slide.addText(item.date.toUpperCase(), {
                x: sx,
                y: cursorY,
                w: stepW,
                h: 0.18,
                align: 'center',
                fontSize: 10.5,
                bold: true,
                color: dotColor(item.status),
                fontFace: brandKit.fonts.heading,
                margin: [0, 0, 0, 0],
              });
            }
            slide.addShape('ellipse', {
              x: sx + (stepW - 0.18) / 2,
              y: cursorY + dateOffset,
              w: 0.18,
              h: 0.18,
              fill: { color: dotColor(item.status) },
              line: { color: 'FFFFFF', width: 1 },
            });
            slide.addText(item.title, {
              x: sx + 0.04,
              y: cursorY + dateOffset + 0.23,
              w: Math.max(0.4, stepW - 0.08),
              h: 0.24,
              align: 'center',
              fontSize: 10.5,
              bold: true,
              color: stripHash(brandKit.colors.primary),
              fontFace: brandKit.fonts.heading,
              margin: [0, 0, 0, 0],
              fit: 'shrink',
            });
            if (item.description?.trim()) {
              slide.addText(item.description, {
                x: sx + 0.04,
                y: cursorY + dateOffset + 0.47,
                w: Math.max(0.4, stepW - 0.08),
                h: 0.34,
                align: 'center',
                fontSize: 9.5,
                color: stripHash(brandKit.colors.mutedText),
                fontFace: brandKit.fonts.body,
                margin: [0, 0, 0, 0],
              });
            }
          });
        }
        break;
      }
      case 'key-value': {
        const kv = cmp as KeyValueComponent;
        if (kv.items.length === 0) break;
        const valColCount = Math.max(1, kv.items[0]?.values.length ?? 1);
        const colW =
          kv.columnWeights && kv.columnWeights.length > 0
            ? computeColumnWidths(innerW, valColCount + 1, kv.columnWeights, [
                1.4,
                ...Array.from({ length: valColCount }, () => 1),
              ])
            : (() => {
                const keyW = innerW * (valColCount === 1 ? 0.56 : 0.42);
                const valW = (innerW - keyW) / valColCount;
                return [keyW, ...Array.from({ length: valColCount }, () => valW)];
              })();
        const rowBorder: [
          PptxGenJS.BorderProps,
          PptxGenJS.BorderProps,
          PptxGenJS.BorderProps,
          PptxGenJS.BorderProps,
        ] = [
          { type: 'none' },
          { type: 'none' },
          { color: stripHash(brandKit.colors.border), pt: 0.5 },
          { type: 'none' },
        ];
        const tableRows: PptxGenJS.TableRow[] = kv.items.map((row) => [
          {
            text: row.key,
            options: {
              align: 'left',
              valign: 'middle',
              fontFace: brandKit.fonts.body,
              fontSize: 9.5,
              color: stripHash(brandKit.colors.mutedText),
              border: rowBorder,
            },
          },
          ...Array.from({ length: valColCount }, (_, ci) => ({
            text: row.values[ci] ?? '',
            options: {
              align: 'right' as const,
              valign: 'middle' as const,
              fontFace: brandKit.fonts.heading,
              fontSize: 9.5,
              bold: true,
              color: stripHash(brandKit.colors.primary),
              border: rowBorder,
            },
          })),
        ]);
        slide.addTable(tableRows, {
          x: innerX,
          y: cursorY,
          w: innerW,
          colW,
          rowH: Math.max(0.28, cmpH / kv.items.length),
          margin: [3, 2, 3, 2],
        });
        break;
      }
      case 'diagram':
        addDiagramComponent(pres, slide, cmp as DiagramComponent, innerX, cursorY, innerW, cmpH, brandKit);
        break;
      case 'spacer': {
        const sp = cmp as SpacerComponent;
        const arrow = sp.arrow ?? 'none';
        if (arrow !== 'none') {
          const shapeMap = {
            down: 'downArrow',
            up: 'upArrow',
            right: 'rightArrow',
            left: 'leftArrow',
          } as const;
          const isVert = arrow === 'down' || arrow === 'up';
          const aw = isVert
            ? Math.max(0.16, Math.min(0.42, cmpH * 0.72))
            : Math.max(0.24, Math.min(0.55, cmpH * 1.15));
          const ah = isVert
            ? Math.max(0.14, Math.min(0.42, cmpH * 0.82))
            : Math.max(0.14, Math.min(0.32, cmpH * 0.62));
          slide.addShape(shapeMap[arrow], {
            x: innerX + (innerW - aw) / 2,
            y: cursorY + (cmpH - ah) / 2,
            w: aw,
            h: ah,
            fill: { color: stripHash(brandKit.colors.accent) },
            line: { type: 'none' },
          });
        }
        break;
      }
    }

    cursorY += cmpH + 0.12;
  }
}

async function renderModuleToPptx(
  pres: PptxGenJS,
  slide: PptxGenJS.Slide,
  mod: ModularNode,
  rect: RectInches,
  brandKit: BrandKit,
  depth = 0
): Promise<void> {
  const isSub = depth > 0;
  // Module container frame
  if (mod.style === 'card') {
    slide.addShape('roundRect', {
      x: rect.x,
      y: rect.y,
      w: rect.w,
      h: rect.h,
      fill: { color: stripHash(brandKit.colors.background) },
      line: mod.hideBorder
        ? { type: 'none' }
        : { color: stripHash(brandKit.colors.border), width: isSub ? 0.5 : 0.75 },
      rectRadius: Math.max(0.03, 0.07 - depth * 0.015),
    });
  } else if (mod.style === 'tinted') {
    slide.addShape('roundRect', {
      x: rect.x,
      y: rect.y,
      w: rect.w,
      h: rect.h,
      fill: { color: stripHash(brandKit.colors.surface) },
      line: mod.hideBorder
        ? { type: 'none' }
        : { color: stripHash(brandKit.colors.border), width: 0.5 },
      rectRadius: Math.max(0.03, 0.07 - depth * 0.015),
    });
  } else if (!mod.hideBorder) {
    // Minimal style: subtle top accent rule only
    slide.addShape('rect', {
      x: rect.x,
      y: rect.y,
      w: rect.w,
      h: isSub ? 0.02 : 0.035,
      fill: { color: stripHash(brandKit.colors.accent) },
      line: { type: 'none' },
    });
  }

  const padX = mod.style === 'minimal' ? 0.04 : depth === 0 ? 0.16 : depth === 1 ? 0.11 : 0.08;
  const innerX = rect.x + padX;
  const innerW = Math.max(0.25, rect.w - padX * 2);
  let cursorY = rect.y + (mod.style === 'minimal' ? 0.09 : depth === 0 ? 0.15 : 0.09);
  const bottomLimit = rect.y + rect.h - (depth === 0 ? 0.12 : 0.07);

  if (mod.showTitle !== false && mod.title.trim()) {
    const titleFontSize = 10;
    const titleH = 0.24;
    slide.addText(mod.title, {
      x: innerX,
      y: cursorY,
      w: innerW,
      h: titleH,
      fontFace: brandKit.fonts.heading,
      fontSize: titleFontSize,
      bold: true,
      color: stripHash(brandKit.colors.primary),
      margin: [0, 0, 0, 0],
      valign: 'middle',
      fit: 'shrink',
    });
    cursorY += titleH + 0.02;
    // Subtle header divider line inside module
    slide.addShape('rect', {
      x: innerX,
      y: cursorY,
      w: Math.min(innerW, 0.7),
      h: 0.018,
      fill: { color: stripHash(brandKit.colors.accent) },
      line: { type: 'none' },
    });
    cursorY += 0.08;
  }

  // Recursive nested sub-modules (vertical or horizontal)
  if (depth < 6 && mod.subModules && mod.subModules.length > 0) {
    const innerRect: RectInches = {
      x: innerX,
      y: cursorY,
      w: innerW,
      h: Math.max(0.25, bottomLimit - cursorY),
    };
    const gap = depth === 0 ? 0.1 : 0.07;
    const dir = mod.subDirection ?? 'vertical';
    const subRects = splitRectByWeights(
      innerRect,
      mod.subModules.map((sm) => sm.weight ?? 1),
      dir,
      gap
    );
    for (let i = 0; i < mod.subModules.length; i++) {
      if (mod.showSubDividers && i > 0) {
        const prev = subRects[i - 1];
        const curr = subRects[i];
        const thickness = 0.012;
        if (dir === 'horizontal') {
          const midX = (prev.x + prev.w + curr.x) / 2 - thickness / 2;
          slide.addShape('rect', {
            x: midX,
            y: innerRect.y,
            w: thickness,
            h: innerRect.h,
            fill: { color: stripHash(brandKit.colors.border) },
            line: { type: 'none' },
          });
        } else {
          const midY = (prev.y + prev.h + curr.y) / 2 - thickness / 2;
          slide.addShape('rect', {
            x: innerRect.x,
            y: midY,
            w: innerRect.w,
            h: thickness,
            fill: { color: stripHash(brandKit.colors.border) },
            line: { type: 'none' },
          });
        }
      }
      await renderModuleToPptx(pres, slide, mod.subModules[i], subRects[i], brandKit, depth + 1);
    }
    return;
  }

  await renderComponentsIntoRect(
    pres,
    slide,
    mod.components,
    innerX,
    cursorY,
    innerW,
    bottomLimit,
    brandKit,
    mod.contentAlign ?? 'left',
    mod.contentVAlign ?? 'top'
  );
}

async function renderSlideToPptx(
  pres: PptxGenJS,
  slideData: Slide,
  pageNumber: number,
  totalPages: number,
  brandKit: BrandKit
): Promise<void> {
  const slide = pres.addSlide();
  slide.background = { color: stripHash(brandKit.colors.background) };

  // Top accent bar
  slide.addShape('rect', {
    x: 0,
    y: 0,
    w: SLIDE_WIDTH_IN,
    h: 0.08,
    fill: { color: stripHash(brandKit.colors.primary) },
    line: { type: 'none' },
  });

  // Optional logo top-right
  if (brandKit.logoDataUrl) {
    slide.addImage({
      data: brandKit.logoDataUrl,
      x: SLIDE_WIDTH_IN - 1.55,
      y: 0.25,
      w: 1.05,
      h: 0.42,
      sizing: { type: 'contain', w: 1.05, h: 0.42 },
    });
  }

  // Kicker
  if (slideData.kicker.trim()) {
    slide.addText(slideData.kicker.toUpperCase(), {
      x: BODY_LEFT,
      y: 0.25,
      w: BODY_WIDTH - (brandKit.logoDataUrl ? 1.4 : 0),
      h: 0.22,
      fontFace: brandKit.fonts.heading,
      fontSize: 8.5,
      bold: true,
      color: stripHash(brandKit.colors.accent),
      charSpacing: 1.2,
      margin: [0, 0, 0, 0],
    });
  }

  // Action Title
  slide.addText(slideData.actionTitle || 'Tiêu đề hành động của slide', {
    x: BODY_LEFT,
    y: 0.47,
    w: BODY_WIDTH - (brandKit.logoDataUrl ? 1.4 : 0),
    h: 0.62,
    fontFace: brandKit.fonts.heading,
    fontSize: 19,
    bold: true,
    color: stripHash(brandKit.colors.primary),
    valign: 'top',
    margin: [0, 0, 0, 0],
    fit: 'shrink',
    lineSpacingMultiple: 1.08,
  });

  // Subtitle
  if (slideData.subtitle.trim()) {
    const subtitleRuns = parseBoldRuns(slideData.subtitle, {
      fontFace: brandKit.fonts.body,
      fontSize: 10.5,
      color: stripHash(brandKit.colors.mutedText),
    });
    slide.addText(subtitleRuns, {
      x: BODY_LEFT,
      y: 1.1,
      w: BODY_WIDTH,
      h: 0.28,
      margin: [0, 0, 0, 0],
    });
  }

  // Header divider line
  slide.addShape('rect', {
    x: BODY_LEFT,
    y: 1.42,
    w: BODY_WIDTH,
    h: 0.015,
    fill: { color: stripHash(brandKit.colors.border) },
    line: { type: 'none' },
  });

  const layoutDef = getLayoutDefinition(slideData.layoutId);
  const resolvedSlots = resolveSlideSlots(slideData.layoutId, slideData.moduleWeights);

  // Timeline connector & step badges
  if (layoutDef.isTimeline) {
    slide.addShape('rect', {
      x: BODY_LEFT + 0.2,
      y: BODY_TOP + 0.19,
      w: BODY_WIDTH - 0.4,
      h: 0.03,
      fill: { color: stripHash(brandKit.colors.border) },
      line: { type: 'none' },
    });
    resolvedSlots.forEach((slot, idx) => {
      slide.addShape('ellipse', {
        x: slot.x + 0.1,
        y: BODY_TOP + 0.02,
        w: 0.36,
        h: 0.36,
        fill: { color: stripHash(idx % 2 === 0 ? brandKit.colors.primary : brandKit.colors.accent) },
        line: { type: 'none' },
      });
      slide.addText(String(idx + 1), {
        x: slot.x + 0.1,
        y: BODY_TOP + 0.02,
        w: 0.36,
        h: 0.36,
        align: 'center',
        valign: 'middle',
        bold: true,
        fontSize: 11,
        fontFace: brandKit.fonts.heading,
        color: 'FFFFFF',
        margin: [0, 0, 0, 0],
      });
    });
  }

  // Modules
  for (let i = 0; i < resolvedSlots.length; i++) {
    const mod = slideData.modules[i];
    if (!mod) continue;
    await renderModuleToPptx(pres, slide, mod, resolvedSlots[i], brandKit);
  }

  // Footer rule
  slide.addShape('rect', {
    x: BODY_LEFT,
    y: SLIDE_HEIGHT_IN - 0.56,
    w: BODY_WIDTH,
    h: 0.01,
    fill: { color: stripHash(brandKit.colors.border) },
    line: { type: 'none' },
  });

  // Footer left: Source
  const footerLeft = slideData.source.trim()
    ? `Nguồn: ${slideData.source.trim()}`
    : brandKit.footer.companyName;
  slide.addText(footerLeft, {
    x: BODY_LEFT,
    y: SLIDE_HEIGHT_IN - 0.48,
    w: 7.5,
    h: 0.28,
    fontFace: brandKit.fonts.body,
    fontSize: 8,
    color: stripHash(brandKit.colors.mutedText),
    valign: 'middle',
    margin: [0, 0, 0, 0],
  });

  // Footer right: Confidential + Company + Page Number
  const rightParts = [
    brandKit.footer.companyName && slideData.source.trim() ? brandKit.footer.companyName : '',
    brandKit.footer.confidentialLabel.trim(),
    brandKit.footer.showPageNumber ? `${pageNumber} / ${totalPages}` : '',
  ].filter(Boolean);

  slide.addText(rightParts.join('  |  '), {
    x: SLIDE_WIDTH_IN - 5.3,
    y: SLIDE_HEIGHT_IN - 0.48,
    w: 4.8,
    h: 0.28,
    fontFace: brandKit.fonts.body,
    fontSize: 8,
    color: stripHash(brandKit.colors.mutedText),
    align: 'right',
    valign: 'middle',
    margin: [0, 0, 0, 0],
  });
}

export async function exportDeckToPptx(
  deck: Deck,
  brandKit: BrandKit,
  options: ExportOptions = {}
): Promise<ExportResult> {
  const PptxCtor =
    (PptxGenJS as unknown as { default?: typeof PptxGenJS }).default ?? PptxGenJS;
  const pres = new PptxCtor();
  pres.layout = 'LAYOUT_WIDE';
  pres.author = brandKit.footer.companyName || 'Modular Deck Studio';
  pres.company = brandKit.footer.companyName || '';
  pres.title = deck.title;

  const targetSlides =
    options.scope === 'current-slide' && options.activeSlideId
      ? deck.slides.filter((s) => s.id === options.activeSlideId)
      : deck.slides;

  const slidesToRender = targetSlides.length > 0 ? targetSlides : deck.slides;

  for (let i = 0; i < slidesToRender.length; i++) {
    await renderSlideToPptx(pres, slidesToRender[i], i + 1, slidesToRender.length, brandKit);
  }

  const fileName = sanitizeFileName(
    options.scope === 'current-slide' && slidesToRender[0]
      ? `${deck.title}-slide`
      : deck.title
  );

  if (options.dryRun) {
    const out = await pres.write({ outputType: 'uint8array' });
    return {
      fileName,
      slideCount: slidesToRender.length,
      bytes: out as Uint8Array,
    };
  }

  await pres.writeFile({ fileName });
  return {
    fileName,
    slideCount: slidesToRender.length,
  };
}
