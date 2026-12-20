import type { LucideIcon } from 'lucide-react';
import {
  TrendingUp,
  Target,
  ShieldCheck,
  Users,
  Lightbulb,
  BarChart3,
  Clock,
  Globe,
  Layers,
  Award,
  AlertTriangle,
  CheckCircle2,
  Briefcase,
  Cpu,
  Rocket,
  DollarSign,
} from 'lucide-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

export interface BusinessIconEntry {
  name: string;
  label: string;
  Icon: LucideIcon;
}

export const BUSINESS_ICONS: BusinessIconEntry[] = [
  { name: 'trending-up', label: 'Tăng trưởng', Icon: TrendingUp },
  { name: 'target', label: 'Mục tiêu', Icon: Target },
  { name: 'shield-check', label: 'Bảo mật / Rủi ro', Icon: ShieldCheck },
  { name: 'users', label: 'Khách hàng / Nhân sự', Icon: Users },
  { name: 'lightbulb', label: 'Sáng kiến', Icon: Lightbulb },
  { name: 'bar-chart', label: 'Dữ liệu', Icon: BarChart3 },
  { name: 'clock', label: 'Tiến độ', Icon: Clock },
  { name: 'globe', label: 'Thị trường', Icon: Globe },
  { name: 'layers', label: 'Cấu trúc', Icon: Layers },
  { name: 'award', label: 'Thành tựu', Icon: Award },
  { name: 'alert', label: 'Lưu ý', Icon: AlertTriangle },
  { name: 'check', label: 'Hoàn thành', Icon: CheckCircle2 },
  { name: 'briefcase', label: 'Kinh doanh', Icon: Briefcase },
  { name: 'cpu', label: 'Công nghệ', Icon: Cpu },
  { name: 'rocket', label: 'Triển khai', Icon: Rocket },
  { name: 'dollar', label: 'Tài chính', Icon: DollarSign },
];

export function getBusinessIcon(iconName: string): LucideIcon {
  return BUSINESS_ICONS.find((entry) => entry.name === iconName)?.Icon ?? Target;
}

const iconPngCache = new Map<string, string>();

/**
 * Rasterizes a Lucide business icon to a transparent PNG data URL for crisp,
 * cross-version PowerPoint compatibility while keeping text native.
 */
export async function renderIconToPngDataUrl(
  iconName: string,
  colorHex: string,
  sizePx = 96
): Promise<string | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }

  const key = `${iconName}_${colorHex}_${sizePx}`;
  const cached = iconPngCache.get(key);
  if (cached) return cached;

  const Icon = getBusinessIcon(iconName);
  const svgMarkup = renderToStaticMarkup(
    createElement(Icon, {
      color: colorHex,
      size: sizePx,
      strokeWidth: 2,
      xmlns: 'http://www.w3.org/2000/svg',
    })
  );

  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = sizePx;
    canvas.height = sizePx;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, sizePx, sizePx);
    const pngUrl = canvas.toDataURL('image/png');
    iconPngCache.set(key, pngUrl);
    return pngUrl;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
