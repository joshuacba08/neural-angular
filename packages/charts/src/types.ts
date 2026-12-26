import type { EChartsCoreOption, EChartsType, use } from 'echarts/core';

export type NChartRenderer = 'svg' | 'canvas';

export type NChartThemeMode = 'auto' | 'dark' | 'light';

export type NChartResolvedTheme = 'dark' | 'light';

export type NChartPalettePreset = 'neural' | 'ocean' | 'emerald';

export type NChartKind =
  | 'line'
  | 'range-area'
  | 'bar'
  | 'waterfall'
  | 'pie'
  | 'gauge'
  | 'scatter'
  | 'radar'
  | 'polar'
  | 'heatmap'
  | 'treemap'
  | 'candlestick'
  | 'combo'
  | 'synced';

export type NChartLineStyle = 'solid' | 'dashed' | 'dotted';

/** How the x axis reads its values. */
export type NChartAxisType = 'category' | 'value' | 'time' | 'log';

/** How the values are written: options of `Intl.NumberFormat`, or a function. */
export type NChartValueFormat = Intl.NumberFormatOptions | ((value: number) => string);

export type NChartSeriesType = 'line' | 'bar' | 'scatter' | 'area';

export interface NChartPalette {
  canvas: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  border: string;
  gridLine: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  fontBody: string;
  fontMono: string;
  series: readonly string[];
}

export interface NChartSeriesConfig {
  name: string;
  type?: NChartSeriesType;
  data: ReadonlyArray<
    number | null | readonly [number | string, number | null] | Record<string, unknown>
  >;
  color?: string;
  smooth?: boolean;
  area?: boolean;
  stack?: string;
  lineStyle?: NChartLineStyle;
  yAxisIndex?: number;
  barMaxWidth?: number;
  showSymbol?: boolean;
  /** Writes the value next to each point or bar. */
  showValues?: boolean;
  sampling?: 'lttb' | 'average' | 'min' | 'max' | 'sum';
}

export interface NChartBandConfig {
  label: string;
  from: string | number;
  to: string | number;
  color?: string;
  opacity?: number;
}

export interface NChartAnnotationConfig {
  label: string;
  sublabel?: string;
  coord: readonly [string | number, number];
  seriesName?: string;
  color?: string;
}

export interface NChartReferenceLineConfig {
  label: string;
  value: number;
  color?: string;
  lineStyle?: NChartLineStyle;
}

export interface NChartPointEvent {
  seriesName: string;
  name: string;
  dataIndex: number;
  seriesIndex: number;
  value: unknown;
  rawEvent: unknown;
}

export interface NChartReadyEvent {
  instance: EChartsType;
  renderer: NChartRenderer;
  theme: NChartResolvedTheme;
}

export interface NeuralChartsConfig {
  /** Default rendering engine. Both SVG and Canvas share the exact same API. */
  renderer: NChartRenderer;
  /** Default theme behavior ('auto' tracks data-n-theme / data-site-theme / OS). */
  theme: NChartThemeMode;
  /** Default series color palette preset ('neural', 'ocean', or 'emerald'). */
  palette: NChartPalettePreset;
  /** Enables smooth enter and update transitions (automatically respects reduced motion). */
  animations: boolean;
  /**
   * Loads more parts of ECharts for raw `options`, such as
   * `async () => [(await import('echarts/charts')).SankeyChart]`.
   */
  loadModules?: () => Promise<NEChartsModules>;
}

/** Parts of ECharts that `echarts.use()` accepts. */
export type NEChartsModules = Extract<Parameters<typeof use>[0], unknown[]>;

export type NChartOption = EChartsCoreOption;

/** An ECharts option, or a function that makes it with the colors of the theme. */
export type NChartOptionSource = NChartOption | ((palette: NChartPalette) => NChartOption);

/** Options of an exported image. */
export interface NChartImageOptions {
  /** Pixels of a PNG for each CSS pixel. */
  pixelRatio?: number;
  /** Color behind the chart. By default, the one of the surface. Use `'transparent'` for none. */
  background?: string;
}
