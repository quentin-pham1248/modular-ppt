export type SafeFontFamily =
  | 'Arial'
  | 'Calibri'
  | 'Segoe UI'
  | 'Roboto'
  | 'Be Vietnam Pro';

export type LayoutId =
  | 'single'
  | 'two-columns'
  | 'three-columns'
  | 'four-columns'
  | 'grid-2x2'
  | 'hero-left-3'
  | 'hero-left-2'
  | 'hero-right-3'
  | 'hero-right-2'
  | 'hero-top-3'
  | 'hero-top-2'
  | 'hero-bottom-3'
  | 'hero-bottom-2';

export type ModuleStyle = 'card' | 'tinted' | 'minimal';

export type SplitDirection = 'vertical' | 'horizontal';

export type TrendDirection = 'up' | 'down' | 'neutral';

export type ChartType = 'bar' | 'hbar' | 'line' | 'pie' | 'donut';

export type SemanticTone = 'info' | 'success' | 'warning' | 'danger';
export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

export type ImageFit = 'contain' | 'cover';

export type TextFontSize = 'sm' | 'md' | 'lg';

export interface BrandColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  border: string;
  text: string;
  mutedText: string;
}

export interface BrandFonts {
  heading: SafeFontFamily;
  body: SafeFontFamily;
}

export interface BrandFooter {
  companyName: string;
  confidentialLabel: string;
  showPageNumber: boolean;
}

export interface BrandKit {
  id: string;
  name: string;
  colors: BrandColors;
  fonts: BrandFonts;
  logoDataUrl: string | null;
  footer: BrandFooter;
}

export interface TextComponent {
  id: string;
  type: 'text';
  mode: 'paragraph' | 'bullets';
  content: string;
  bullets: string[];
  fontSize?: TextFontSize;
}

export type TextAlign = 'left' | 'center' | 'right';

export interface KpiComponent {
  id: string;
  type: 'kpi';
  value: string;
  unit?: string;
  label: string;
  trend?: TrendDirection;
  trendText?: string;
  /** Whether to show the trend indicator row (defaults to true) */
  showTrend?: boolean;
  /** Horizontal alignment inside the KPI card (defaults to 'left') */
  align?: TextAlign;
}

export interface ChartSeries {
  name: string;
  values: number[];
}

export interface ChartComponent {
  id: string;
  type: 'chart';
  chartType: ChartType;
  title?: string;
  /** Optional center callout text displayed inside donut charts */
  centerText?: string;
  labels: string[];
  series: ChartSeries[];
  showLegend: boolean;
  showValues: boolean;
}

export interface TableComponent {
  id: string;
  type: 'table';
  headers: string[];
  rows: string[][];
}

export interface ImageComponent {
  id: string;
  type: 'image';
  dataUrl: string;
  caption?: string;
  fit: ImageFit;
}

export interface IconLabelComponent {
  id: string;
  type: 'icon-label';
  iconName: string;
  title: string;
  description: string;
  /** Whether to show the icon badge (defaults to true) */
  showIcon?: boolean;
  /** Horizontal alignment (defaults to 'left') */
  align?: TextAlign;
}

export interface BigIconComponent {
  id: string;
  type: 'big-icon';
  iconName: string;
  showCaption: boolean;
  caption: string;
  size?: 'md' | 'lg' | 'xl';
}

export interface CalloutComponent {
  id: string;
  type: 'callout';
  tone: SemanticTone;
  label: string;
  text: string;
}

export interface ProgressBarItem {
  label: string;
  value: number;
  max?: number;
  displayText?: string;
}

export interface ProgressBarComponent {
  id: string;
  type: 'progress-bar';
  items: ProgressBarItem[];
  tone?: 'accent' | 'primary' | 'success' | 'warning';
}

export interface BadgeItem {
  text: string;
  tone: BadgeTone;
}

export interface BadgesComponent {
  id: string;
  type: 'badges';
  items: BadgeItem[];
}

export interface DividerComponent {
  id: string;
  type: 'divider';
  label?: string;
  align?: 'left' | 'center';
}

export interface MiniStepItem {
  title: string;
  description?: string;
}

export interface MiniStepsComponent {
  id: string;
  type: 'mini-steps';
  direction?: SplitDirection;
  items: MiniStepItem[];
}

export type SlideComponent =
  | TextComponent
  | KpiComponent
  | ChartComponent
  | TableComponent
  | ImageComponent
  | IconLabelComponent
  | BigIconComponent
  | CalloutComponent
  | ProgressBarComponent
  | BadgesComponent
  | DividerComponent
  | MiniStepsComponent;

export type ComponentType = SlideComponent['type'];

export interface SubModule {
  id: string;
  title: string;
  /** Whether to render the title bar (defaults to true) */
  showTitle?: boolean;
  style: ModuleStyle;
  /** Relative size weight inside its parent container (default 1) */
  weight?: number;
  components: SlideComponent[];
  /** Optional nested sub-modules (recursive horizontal/vertical splits) */
  subModules?: SubModule[];
  /** Layout direction for nested subModules (defaults to 'vertical') */
  subDirection?: SplitDirection;
}

export interface Module {
  id: string;
  title: string;
  /** Whether to render the title bar (defaults to true) */
  showTitle?: boolean;
  style: ModuleStyle;
  components: SlideComponent[];
  /** Optional sub-modules inside this module (recursive tree) */
  subModules?: SubModule[];
  /** Layout direction for subModules (defaults to 'vertical') */
  subDirection?: SplitDirection;
}

export type ModularNode = Module | SubModule;

export interface Slide {
  id: string;
  kicker: string;
  actionTitle: string;
  subtitle: string;
  layoutId: LayoutId;
  source: string;
  /** Optional relative size weights for top-level modules (e.g. [1, 1, 2] = 1/4 : 1/4 : 1/2) */
  moduleWeights?: number[];
  modules: Module[];
}

export interface Deck {
  id: string;
  title: string;
  brandKitId: string;
  slides: Slide[];
  updatedAt: string;
}

export interface WorkspaceState {
  schemaVersion: 1;
  activeDeckId: string;
  decks: Deck[];
  brandKits: BrandKit[];
}
