import PptxGenJS from 'pptxgenjs';
import type {
  BadgesComponent,
  BigIconComponent,
  BrandKit,
  CalloutComponent,
  ChartComponent,
  Deck,
  DividerComponent,
  IconLabelComponent,
  ImageComponent,
  KpiComponent,
  MiniStepsComponent,
  ModularNode,
  ProgressBarComponent,
  Slide,
  SlideComponent,
  TableComponent,
  TextComponent,
} from '../types/deck';
import {
  BODY_LEFT,
  BODY_TOP,
  BODY_WIDTH,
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
      return Math.max(1.3, Math.min(remainingH, 2.55));
    case 'table':
      return Math.max(0.85, Math.min(remainingH, (component.rows.length + 1) * 0.34 + 0.12));
    case 'image':
      return Math.max(1.0, Math.min(remainingH, component.caption ? 2.1 : 1.8));
    case 'icon-label': {
      const descLines = Math.max(1, Math.ceil(component.description.length / Math.max(14, charsPerLine - 6)));
      return Math.min(remainingH, Math.max(0.68, 0.34 + descLines * 0.21));
    }
    case 'big-icon': {
      const iconH = component.size === 'xl' ? 1.05 : component.size === 'md' ? 0.62 : 0.82;
      const capH = component.showCaption && component.caption.trim() ? 0.3 : 0.1;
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
      return Math.min(remainingH, component.label?.trim() ? 0.28 : 0.18);
    case 'mini-steps':
      return Math.min(
        remainingH,
        (component.direction ?? 'horizontal') === 'vertical'
          ? Math.max(0.65, component.items.length * 0.48)
          : 0.95
      );
  }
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
  const fontSize = fontPtsForText(cmp.fontSize, cmp.mode === 'bullets');
  if (cmp.mode === 'bullets') {
    const items = cmp.bullets.filter((b) => b.trim().length > 0);
    if (items.length === 0) return;
    slide.addText(
      items.map((text) => ({
        text,
        options: {
          bullet: { code: '2022' },
          color: stripHash(brandKit.colors.text),
          fontFace: brandKit.fonts.body,
          fontSize,
          paraSpaceAfter: 4,
          breakLine: true,
        },
      })),
      {
        x,
        y,
        w,
        h,
        valign: 'top',
        margin: [2, 2, 2, 2],
        lineSpacingMultiple: 1.15,
      }
    );
  } else {
    if (!cmp.content.trim()) return;
    slide.addText(cmp.content, {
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

  const borderSpec = { pt: 0.5, color: stripHash(brandKit.colors.border) };
  const headerRow: PptxGenJS.TableCell[] = cmp.headers.map((header) => ({
    text: header,
    options: {
      fill: { color: stripHash(brandKit.colors.primary) },
      color: 'FFFFFF',
      bold: true,
      fontFace: brandKit.fonts.heading,
      fontSize: 9,
      align: 'left',
      valign: 'middle',
      border: [borderSpec, borderSpec, borderSpec, borderSpec],
    },
  }));

  const bodyRows: PptxGenJS.TableCell[][] = cmp.rows.map((row, rowIdx) =>
    cmp.headers.map((_, colIdx) => ({
      text: row[colIdx] ?? '',
      options: {
        fill: {
          color: rowIdx % 2 === 1 ? stripHash(brandKit.colors.surface) : stripHash(brandKit.colors.background),
        },
        color: stripHash(brandKit.colors.text),
        fontFace: brandKit.fonts.body,
        fontSize: 8.5,
        align: colIdx === 0 ? 'left' : 'right',
        valign: 'middle',
        border: [borderSpec, borderSpec, borderSpec, borderSpec],
      },
    }))
  );

  slide.addTable([headerRow, ...bodyRows], {
    x,
    y,
    w,
    h,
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
  const imgH = Math.max(0.4, h - captionH);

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
  brandKit: BrandKit
): Promise<void> {
  const capReserve = cmp.showCaption && cmp.caption.trim() ? 0.28 : 0;
  const maxBox = Math.max(0.35, Math.min(w, h - capReserve));
  const targetBox = cmp.size === 'xl' ? 0.96 : cmp.size === 'md' ? 0.56 : 0.76;
  const boxSize = Math.min(targetBox, maxBox);
  const iconSize = boxSize * 0.58;
  const boxX = x + (w - boxSize) / 2;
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

  if (cmp.showCaption && cmp.caption.trim()) {
    slide.addText(cmp.caption, {
      x,
      y: boxY + boxSize + 0.05,
      w,
      h: 0.26,
      fontFace: brandKit.fonts.heading,
      fontSize: 9.5,
      bold: true,
      color: stripHash(brandKit.colors.primary),
      align: 'center',
      valign: 'top',
      margin: [0, 0, 0, 0],
    });
  }
}

function addCalloutComponent(
  slide: PptxGenJS.Slide,
  cmp: CalloutComponent,
  x: number,
  y: number,
  w: number,
  h: number,
  brandKit: BrandKit
): void {
  const toneMap = {
    info: { bg: 'EFF6FF', accent: stripHash(brandKit.colors.primary), label: stripHash(brandKit.colors.primary) },
    success: { bg: 'ECFDF5', accent: '059669', label: '065F46' },
    warning: { bg: 'FFFBEB', accent: 'D97706', label: '92400E' },
    danger: { bg: 'FEF2F2', accent: 'DC2626', label: '991B1B' },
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

  if (cmp.label.trim()) {
    slide.addText(cmp.label.toUpperCase(), {
      x: x + 0.14,
      y: y + 0.06,
      w: w - 0.22,
      h: 0.18,
      fontFace: brandKit.fonts.heading,
      fontSize: 7.5,
      bold: true,
      color: toneMap.label,
      margin: [0, 0, 0, 0],
    });
  }
  slide.addText(cmp.text, {
    x: x + 0.14,
    y: y + (cmp.label.trim() ? 0.23 : 0.08),
    w: w - 0.22,
    h: Math.max(0.2, h - (cmp.label.trim() ? 0.28 : 0.14)),
    fontFace: brandKit.fonts.body,
    fontSize: 9.5,
    color: stripHash(brandKit.colors.text),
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
      fontSize: 8,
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
  brandKit: BrandKit
): void {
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
      fontSize: 7.5,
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
      fontSize: 7.5,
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

function addMiniStepsComponent(
  slide: PptxGenJS.Slide,
  cmp: MiniStepsComponent,
  x: number,
  y: number,
  w: number,
  brandKit: BrandKit
): void {
  const items = cmp.items;
  if (items.length === 0) return;
  const badgeSize = 0.28;

  if ((cmp.direction ?? 'horizontal') === 'vertical') {
    if (items.length > 1) {
      slide.addShape('rect', {
        x: x + badgeSize / 2 - 0.01,
        y: y + badgeSize / 2,
        w: 0.02,
        h: (items.length - 1) * 0.46,
        fill: { color: stripHash(brandKit.colors.border) },
        line: { type: 'none' },
      });
    }
    items.forEach((step, i) => {
      const rowY = y + i * 0.46;
      const badgeColor = stripHash(i % 2 === 0 ? brandKit.colors.primary : brandKit.colors.accent);
      slide.addShape('ellipse', {
        x,
        y: rowY + 0.02,
        w: badgeSize,
        h: badgeSize,
        fill: { color: badgeColor },
        line: { type: 'none' },
      });
      slide.addText(String(i + 1), {
        x,
        y: rowY + 0.02,
        w: badgeSize,
        h: badgeSize,
        align: 'center',
        valign: 'middle',
        bold: true,
        fontSize: 9,
        fontFace: brandKit.fonts.heading,
        color: 'FFFFFF',
        margin: [0, 0, 0, 0],
      });
      slide.addText(step.title, {
        x: x + badgeSize + 0.1,
        y: rowY,
        w: Math.max(0.5, w - badgeSize - 0.1),
        h: 0.2,
        fontFace: brandKit.fonts.heading,
        fontSize: 9.5,
        bold: true,
        color: stripHash(brandKit.colors.primary),
        margin: [0, 0, 0, 0],
      });
      if (step.description?.trim()) {
        slide.addText(step.description, {
          x: x + badgeSize + 0.1,
          y: rowY + 0.2,
          w: Math.max(0.5, w - badgeSize - 0.1),
          h: 0.22,
          fontFace: brandKit.fonts.body,
          fontSize: 8.5,
          color: stripHash(brandKit.colors.text),
          margin: [0, 0, 0, 0],
        });
      }
    });
    return;
  }

  // Horizontal mini-steps
  const stepW = w / items.length;
  if (items.length > 1) {
    slide.addShape('rect', {
      x: x + stepW / 2,
      y: y + badgeSize / 2 + 0.03,
      w: w - stepW,
      h: 0.02,
      fill: { color: stripHash(brandKit.colors.border) },
      line: { type: 'none' },
    });
  }
  items.forEach((step, i) => {
    const sx = x + i * stepW;
    const badgeColor = stripHash(i % 2 === 0 ? brandKit.colors.primary : brandKit.colors.accent);
    slide.addShape('ellipse', {
      x: sx + (stepW - badgeSize) / 2,
      y: y + 0.03,
      w: badgeSize,
      h: badgeSize,
      fill: { color: badgeColor },
      line: { color: stripHash(brandKit.colors.background), width: 1.5 },
    });
    slide.addText(String(i + 1), {
      x: sx + (stepW - badgeSize) / 2,
      y: y + 0.03,
      w: badgeSize,
      h: badgeSize,
      align: 'center',
      valign: 'middle',
      bold: true,
      fontSize: 9,
      fontFace: brandKit.fonts.heading,
      color: 'FFFFFF',
      margin: [0, 0, 0, 0],
    });
    slide.addText(step.title, {
      x: sx + 0.04,
      y: y + badgeSize + 0.08,
      w: Math.max(0.4, stepW - 0.08),
      h: 0.22,
      align: 'center',
      fontFace: brandKit.fonts.heading,
      fontSize: 8.5,
      bold: true,
      color: stripHash(brandKit.colors.primary),
      margin: [0, 0, 0, 0],
      fit: 'shrink',
    });
    if (step.description?.trim()) {
      slide.addText(step.description, {
        x: sx + 0.04,
        y: y + badgeSize + 0.29,
        w: Math.max(0.4, stepW - 0.08),
        h: 0.34,
        align: 'center',
        valign: 'top',
        fontFace: brandKit.fonts.body,
        fontSize: 7.5,
        color: stripHash(brandKit.colors.mutedText),
        margin: [0, 0, 0, 0],
        lineSpacingMultiple: 1.1,
      });
    }
  });
}

async function renderComponentsIntoRect(
  pres: PptxGenJS,
  slide: PptxGenJS.Slide,
  components: SlideComponent[],
  innerX: number,
  startY: number,
  innerW: number,
  bottomLimit: number,
  brandKit: BrandKit
): Promise<void> {
  let cursorY = startY;
  for (const cmp of components) {
    const remainingH = bottomLimit - cursorY;
    if (remainingH <= 0.18) break;
    const cmpH = estimateRenderHeight(cmp, innerW, remainingH);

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
        await addBigIconComponent(slide, cmp, innerX, cursorY, innerW, cmpH, brandKit);
        break;
      case 'callout':
        addCalloutComponent(slide, cmp, innerX, cursorY, innerW, cmpH, brandKit);
        break;
      case 'progress-bar':
        addProgressBarComponent(slide, cmp, innerX, cursorY, innerW, brandKit);
        break;
      case 'badges':
        addBadgesComponent(slide, cmp, innerX, cursorY, innerW, brandKit);
        break;
      case 'divider':
        addDividerComponent(slide, cmp, innerX, cursorY, innerW, brandKit);
        break;
      case 'mini-steps':
        addMiniStepsComponent(slide, cmp, innerX, cursorY, innerW, brandKit);
        break;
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
      line: { color: stripHash(brandKit.colors.border), width: isSub ? 0.5 : 0.75 },
      rectRadius: Math.max(0.03, 0.07 - depth * 0.015),
    });
  } else if (mod.style === 'tinted') {
    slide.addShape('roundRect', {
      x: rect.x,
      y: rect.y,
      w: rect.w,
      h: rect.h,
      fill: { color: stripHash(brandKit.colors.surface) },
      line: { color: stripHash(brandKit.colors.border), width: 0.5 },
      rectRadius: Math.max(0.03, 0.07 - depth * 0.015),
    });
  } else {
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
    const titleFontSize = depth === 0 ? 12 : depth === 1 ? 10 : 8.5;
    const titleH = depth === 0 ? 0.3 : depth === 1 ? 0.23 : 0.2;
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
      w: Math.min(innerW, depth === 0 ? 0.85 : 0.48),
      h: 0.018,
      fill: { color: stripHash(brandKit.colors.accent) },
      line: { type: 'none' },
    });
    cursorY += depth === 0 ? 0.1 : 0.06;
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
    const subRects = splitRectByWeights(
      innerRect,
      mod.subModules.map((sm) => sm.weight ?? 1),
      mod.subDirection ?? 'vertical',
      gap
    );
    for (let i = 0; i < mod.subModules.length; i++) {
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
    brandKit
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
    slide.addText(slideData.subtitle, {
      x: BODY_LEFT,
      y: 1.1,
      w: BODY_WIDTH,
      h: 0.28,
      fontFace: brandKit.fonts.body,
      fontSize: 10.5,
      color: stripHash(brandKit.colors.mutedText),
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
