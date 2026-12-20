import type { ModularNode, Module, SlideComponent, SubModule } from '../types/deck';
import type { RectInches } from './layouts';
import { splitRectByWeights } from './layouts';

export interface DensityWarning {
  isOverloaded: boolean;
  severity: 'ok' | 'warning' | 'danger';
  message: string;
  utilization: number; // ratio > 1 means likely overflow
}

function estimateComponentHeightIn(component: SlideComponent, widthIn: number): number {
  const charsPerLine = Math.max(18, Math.floor((widthIn - 0.36) / 0.088));
  switch (component.type) {
    case 'text': {
      if (component.mode === 'paragraph') {
        const lines = Math.max(1, Math.ceil(component.content.length / charsPerLine));
        return lines * 0.24 + 0.16;
      }
      const totalLines = component.bullets.reduce(
        (sum, b) => sum + Math.max(1, Math.ceil(b.length / Math.max(14, charsPerLine - 3))),
        0
      );
      return Math.max(1, totalLines) * 0.25 + component.bullets.length * 0.06 + 0.1;
    }
    case 'kpi':
      return component.trendText ? 0.88 : 0.72;
    case 'chart':
      return 1.95;
    case 'table': {
      const rowCount = component.rows.length + 1;
      return rowCount * 0.3 + 0.16;
    }
    case 'image':
      return component.caption ? 1.8 : 1.5;
    case 'icon-label': {
      const descLines = Math.max(1, Math.ceil(component.description.length / Math.max(14, charsPerLine - 6)));
      return Math.max(0.62, 0.3 + descLines * 0.19);
    }
    case 'big-icon': {
      const iconH = component.size === 'xl' ? 1.05 : component.size === 'md' ? 0.6 : 0.8;
      return component.showCaption && component.caption.trim() ? iconH + 0.32 : iconH + 0.12;
    }
    case 'callout': {
      const lines = Math.max(1, Math.ceil(component.text.length / Math.max(16, charsPerLine - 4)));
      return 0.34 + lines * 0.21;
    }
    case 'progress-bar':
      return Math.max(0.45, component.items.length * 0.42 + 0.1);
    case 'badges':
      return Math.max(0.36, Math.ceil(component.items.length / 3) * 0.32);
    case 'divider':
      return component.direction === 'vertical' ? 0.6 : component.label?.trim() ? 0.32 : 0.2;
    case 'mini-steps':
      return (component.direction ?? 'horizontal') === 'vertical'
        ? Math.max(0.65, component.items.length * 0.48)
        : 0.95;
    case 'spacer': {
      if (
        typeof component.customHeightIn === 'number' &&
        Number.isFinite(component.customHeightIn) &&
        component.customHeightIn > 0
      ) {
        return component.customHeightIn;
      }
      return component.size === 'sm'
        ? 0.15
        : component.size === 'lg'
          ? 0.5
          : component.size === 'xl'
            ? 0.8
            : 0.3;
    }
    case 'timeline':
      return (component.direction ?? 'horizontal') === 'vertical'
        ? Math.max(0.75, component.items.length * 0.52)
        : 1.1;
    case 'key-value':
      return Math.max(0.55, component.items.length * 0.34 + 0.1);
  }
}

export function checkBlockDensity(
  title: string,
  components: SlideComponent[],
  rect: RectInches
): DensityWarning {
  const titleReserve = title.trim() ? 0.5 : 0.16;
  const availableH = Math.max(0.5, rect.h - titleReserve - 0.18);
  const gapTotal = Math.max(0, components.length - 1) * 0.12;
  const estimatedH =
    components.reduce((sum, c) => sum + estimateComponentHeightIn(c, rect.w), 0) + gapTotal;

  const utilization = estimatedH / availableH;

  if (utilization > 1.18) {
    return {
      isOverloaded: true,
      severity: 'danger',
      utilization,
      message: 'Content is too dense and may overflow in PowerPoint.',
    };
  }
  if (utilization > 0.96) {
    return {
      isOverloaded: true,
      severity: 'warning',
      utilization,
      message: 'Cell is nearly full. Keep text concise.',
    };
  }
  return {
    isOverloaded: false,
    severity: 'ok',
    utilization,
    message: '',
  };
}

function checkNodeDensityRecursive(node: ModularNode, rect: RectInches, depth: number): DensityWarning {
  const effectiveTitle = node.showTitle === false ? '' : node.title;
  if (node.subModules && node.subModules.length > 0 && depth < 6) {
    const titleReserve = effectiveTitle.trim() ? (depth === 0 ? 0.5 : 0.36) : 0.14;
    const padX = depth === 0 ? 0.14 : 0.1;
    const innerRect: RectInches = {
      x: rect.x + padX,
      y: rect.y + titleReserve,
      w: Math.max(0.5, rect.w - padX * 2),
      h: Math.max(0.4, rect.h - titleReserve - 0.12),
    };
    const subRects = splitRectByWeights(
      innerRect,
      node.subModules.map((sm) => sm.weight ?? 1),
      node.subDirection ?? 'vertical',
      depth === 0 ? 0.1 : 0.07
    );
    let worst: DensityWarning = {
      isOverloaded: false,
      severity: 'ok',
      utilization: 0,
      message: '',
    };
    node.subModules.forEach((sm, idx) => {
      const w = checkNodeDensityRecursive(sm, subRects[idx], depth + 1);
      if (w.utilization > worst.utilization) {
        worst = w;
      }
    });
    return worst;
  }
  return checkBlockDensity(effectiveTitle, node.components, rect);
}

export function checkSubModuleDensity(sub: SubModule, rect: RectInches): DensityWarning {
  return checkNodeDensityRecursive(sub, rect, 1);
}

export function checkModuleDensity(module: Module, rect: RectInches): DensityWarning {
  return checkNodeDensityRecursive(module, rect, 0);
}
