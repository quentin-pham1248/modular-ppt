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
  mode: 'paragraph' | 'bullets' | 'numbered';
  content: string;
  bullets: string[];
  fontSize?: TextFontSize;
}

export type TextAlign = 'left' | 'center' | 'right';
export type VerticalAlign = 'top' | 'middle' | 'bottom';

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
  /** Per-column horizontal alignment (defaults to left for col 0, right for others) */
  columnAligns?: TextAlign[];
  /** Relative width weights per column (defaults to 1 for every column) */
  columnWeights?: number[];
  /** Zero-based body row index to highlight */
  highlightRow?: number | null;
  /** Zero-based column index to highlight */
  highlightCol?: number | null;
  /** Alternate row background striping (defaults to true) */
  zebra?: boolean;
  /** Hide vertical borders between columns (defaults to false) */
  hideVerticalBorders?: boolean;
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
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Caption placement relative to the icon (defaults to 'bottom') */
  captionPosition?: 'bottom' | 'right';
  /** Caption format: short paragraph or bullet list (defaults to 'paragraph') */
  captionMode?: 'paragraph' | 'bullets';
  /** Bullet items used when captionMode === 'bullets' */
  captionBullets?: string[];
}

export interface CalloutComponent {
  id: string;
  type: 'callout';
  tone: SemanticTone;
  label: string;
  text: string;
  /** Whether to show a leading icon (defaults to false for backward compat) */
  showIcon?: boolean;
  /** Optional business icon name (defaults to tone-appropriate icon) */
  iconName?: string;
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
  /** Orientation of the divider rule (defaults to 'horizontal') */
  direction?: SplitDirection;
}

export type DiagramKind =
  | 'list'
  | 'process'
  | 'cycle'
  | 'hierarchy'
  | 'pyramid'
  | 'column-chart'
  | 'bar-chart'
  | 'pie-chart';

export interface DiagramComponent {
  id: string;
  type: 'diagram';
  diagramType: DiagramKind;
  /** Number of visual shapes/layers (2–6, default 4) */
  count?: number;
}

export type SpacerSize = 'sm' | 'md' | 'lg' | 'xl';
export type SpacerArrowDirection = 'none' | 'down' | 'up' | 'right' | 'left';

export interface SpacerComponent {
  id: string;
  type: 'spacer';
  /** Preset vertical space (defaults to 'md') */
  size?: SpacerSize;
  /** Optional custom height in inches (0.05 – 2.5) */
  customHeightIn?: number;
  /** Optional directional arrow rendered inside the spacer (defaults to 'none') */
  arrow?: SpacerArrowDirection;
}

export type TimelineStatus = 'done' | 'in-progress' | 'upcoming';

export interface TimelineItem {
  date: string;
  title: string;
  description?: string;
  status?: TimelineStatus;
}

export interface TimelineComponent {
  id: string;
  type: 'timeline';
  direction?: SplitDirection;
  /** Whether to show the top label (e.g. Q1, Q2, Q3) above each milestone (defaults to true) */
  showDate?: boolean;
  items: TimelineItem[];
}

export interface KeyValueRow {
  key: string;
  values: string[];
}

export interface KeyValueComponent {
  id: string;
  type: 'key-value';
  /** First column is left-aligned; all following columns are right-aligned */
  items: KeyValueRow[];
  /** Relative width weights for [key, ...values] columns */
  columnWeights?: number[];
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
  | DiagramComponent
  | SpacerComponent
  | TimelineComponent
  | KeyValueComponent;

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
  /** Horizontal alignment of components inside this cell (defaults to 'left') */
  contentAlign?: TextAlign;
  /** Vertical alignment of components inside this cell (defaults to 'top') */
  contentVAlign?: VerticalAlign;
  /** Hide outer border of this cell (defaults to false) */
  hideBorder?: boolean;
  /** Show divider lines between child cells (defaults to false) */
  showSubDividers?: boolean;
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
  /** Horizontal alignment of components inside this cell (defaults to 'left') */
  contentAlign?: TextAlign;
  /** Vertical alignment of components inside this cell (defaults to 'top') */
  contentVAlign?: VerticalAlign;
  /** Hide outer border of this module/layout (defaults to false) */
  hideBorder?: boolean;
  /** Show divider lines between child cells (defaults to false) */
  showSubDividers?: boolean;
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
