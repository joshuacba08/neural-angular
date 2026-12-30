import type {
  NChartAnnotationConfig,
  NChartAxisType,
  NChartBandConfig,
  NChartOption,
  NChartPalette,
  NChartReferenceLineConfig,
  NChartSeriesConfig,
} from './types.js';

export interface NCompoundChartInput {
  title?: string;
  subtitle?: string;
  categories?: readonly string[];
  /** Type of the x axis. By default it depends on the data. */
  xAxisType?: NChartAxisType;
  xAxisName?: string;
  yAxisName?: string;
  /** Name of the y axis with index 1. */
  secondaryYAxisName?: string;
  yAxisMin?: number;
  yAxisMax?: number;
  /** Draws the bars from left to right. */
  horizontal?: boolean;
  showLegend?: boolean;
  showDataZoom?: boolean;
  /** Adds a pattern to each color, for people who do not see the difference. */
  patterns?: boolean;
  animations?: boolean;
  /** Width of the chart, to divide a long title into lines. */
  width?: number;
  /** Writes the values. */
  formatValue?: (value: number) => string;
  series: readonly NChartSeriesConfig[];
  bands?: readonly NChartBandConfig[];
  annotations?: readonly NChartAnnotationConfig[];
  referenceLines?: readonly NChartReferenceLineConfig[];
}

/** Id of the series that has the bands and the reference lines. It has no data to read. */
export const N_CHART_MARKS_ID = 'n-chart-marks';

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

/** A color of the palette with transparency. The palette can have any CSS color. */
function translucent(color: string, percent: number): string {
  const hex = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(color);
  return hex
    ? `rgba(${hex.slice(1).map((part) => parseInt(part, 16)).join(', ')}, ${percent / 100})`
    : `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}

/** Parts of an option that can be an object or a list of them. */
const LIST_PARTS = new Set([
  'title', 'legend', 'grid', 'xAxis', 'yAxis', 'polar', 'radiusAxis', 'angleAxis',
  'radar', 'dataZoom', 'visualMap', 'series',
]);

function mergeObjects(
  base: Record<string, unknown>,
  overrides: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    const existing = result[key];
    if (isObject(value) && isObject(existing)) {
      result[key] = mergeObjects(existing, value);
    } else if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}

/**
 * Deeply merges user option overrides onto a base Neural chart option without
 * mutating either object. The series, axes and other lists are merged by position.
 */
export function mergeChartOptions(
  base: Record<string, unknown>,
  overrides?: Record<string, unknown> | null,
): NChartOption {
  if (!overrides) return base;
  const lists: Record<string, unknown> = {};
  for (const key of Object.keys(overrides)) {
    const existing = base[key];
    const value = overrides[key];
    if (!LIST_PARTS.has(key) || (!Array.isArray(existing) && !Array.isArray(value))) continue;
    if (existing === undefined || existing === null || !value) continue;
    const items = Array.isArray(existing) ? existing : [existing];
    const changes = Array.isArray(value) ? value : [value];
    lists[key] = Array.from({ length: Math.max(items.length, changes.length) }, (_, i) =>
      isObject(items[i]) && isObject(changes[i])
        ? mergeObjects(items[i], changes[i])
        : (changes[i] ?? items[i]),
    );
  }
  return mergeObjects(base, { ...overrides, ...lists });
}

/** Lines that a text needs. It counts a little more than its real width. */
function countLines(text: string | undefined, charWidth: number, width: number | undefined): number {
  if (!text) return 0;
  return width ? Math.max(1, Math.ceil((text.length * charWidth) / width)) : 1;
}

/** Height of the title and the subtitle, with their margins. */
function headerHeight(title?: string, subtitle?: string, width?: number): number {
  const titleLines = countLines(title, 8.6, width && width - 24);
  const subtitleLines = countLines(subtitle, 6.6, width && width - 24);
  if (!titleLines && !subtitleLines) return 0;
  return 10 + titleLines * 20 + (titleLines && subtitleLines ? 6 : 0) + subtitleLines * 17;
}

/**
 * Builds common Neural-themed chrome (typography, legend, tooltip, axis styles)
 * shared by compound and preset builders.
 */
export function buildBaseChartChrome(
  palette: NChartPalette,
  options: {
    title?: string;
    subtitle?: string;
    showLegend?: boolean;
    animations?: boolean;
    /** Width of the chart, to divide a long title into lines. */
    width?: number;
  } = {},
): Record<string, unknown> {
  const header = headerHeight(options.title, options.subtitle, options.width);
  const wrap = options.width
    ? { width: Math.max(80, options.width - 24), overflow: 'break' }
    : {};

  return {
    backgroundColor: 'transparent',
    color: [...palette.series],
    animation: options.animations ?? true,
    animationDuration: 420,
    animationEasing: 'cubicOut',
    textStyle: {
      fontFamily: palette.fontBody,
      color: palette.text,
    },
    ...(header
      ? {
          title: {
            text: options.title ?? '',
            subtext: options.subtitle ?? '',
            left: 'center',
            top: 4,
            itemGap: 6,
            textStyle: {
              color: palette.text,
              fontFamily: palette.fontBody,
              fontSize: 16,
              lineHeight: 20,
              fontWeight: 600,
              ...wrap,
            },
            subtextStyle: {
              color: palette.textMuted,
              fontFamily: palette.fontBody,
              fontSize: 12.5,
              lineHeight: 17,
              ...wrap,
            },
          },
        }
      : {}),
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      padding: [10, 12],
      textStyle: {
        color: palette.tooltipText,
        fontFamily: palette.fontBody,
        fontSize: 12,
      },
      axisPointer: {
        lineStyle: {
          color: palette.border,
          type: 'dashed',
        },
        label: {
          backgroundColor: palette.surfaceAlt,
          color: palette.text,
          borderColor: palette.border,
          borderWidth: 1,
          fontFamily: palette.fontMono,
          fontSize: 11,
        },
      },
    },
    legend:
      options.showLegend === false
        ? { show: false }
        : {
            show: true,
            type: 'scroll',
            top: header ? header + 4 : 8,
            left: 'center',
            icon: 'roundRect',
            itemWidth: 12,
            itemHeight: 4,
            itemGap: 16,
            inactiveColor: palette.textSubtle,
            pageIconColor: palette.textMuted,
            pageIconInactiveColor: palette.border,
            pageTextStyle: { color: palette.textMuted },
            textStyle: {
              color: palette.textMuted,
              fontFamily: palette.fontBody,
              fontSize: 12,
            },
          },
  };
}

/** The value of a data point, which can be `{ value }`. */
const valueOf = (item: unknown): unknown => (isObject(item) ? item['value'] : item);

/** The first point of the series that is not a gap. */
function firstPoint(series: readonly NChartSeriesConfig[]): unknown {
  for (const { data } of series) {
    for (const item of data) {
      const value = valueOf(item);
      if (value !== null && value !== undefined) return value;
    }
  }
  return undefined;
}

function resolveAxisType(input: NCompoundChartInput): NChartAxisType {
  if (input.xAxisType) return input.xAxisType;
  if (input.categories) return 'category';
  const point = firstPoint(input.series);
  if (!Array.isArray(point)) return 'category';
  if (typeof point[0] === 'number') return 'value';
  return /^\d{4}-\d{2}/.test(String(point[0])) ? 'time' : 'category';
}

/**
 * Compiles the declarative `<n-chart>` compound API (`<n-chart-series>`,
 * `<n-chart-band>`, `<n-chart-annotation>`, `<n-chart-reference-line>`) into
 * a complete, themed ECharts option.
 */
export function buildCompoundChartOption(
  input: NCompoundChartInput,
  palette: NChartPalette,
): NChartOption {
  const horizontal = input.horizontal ?? false;
  const header = headerHeight(input.title, input.subtitle, input.width);
  const showLegend = input.showLegend ?? input.series.length > 1;
  const formatValue = input.formatValue ?? ((value: number) => String(value));
  const formatAny = (value: unknown): string =>
    typeof value === 'number' ? formatValue(value) : value == null ? '–' : String(value);

  const xType = resolveAxisType(input);
  const isPairs = Array.isArray(firstPoint(input.series));
  // Values without categories are numbered. ECharts would read them as the x axis.
  const categories =
    input.categories ??
    (xType === 'category' && !isPairs
      ? Array.from({ length: Math.max(0, ...input.series.map((s) => s.data.length)) }, (_, i) =>
          String(i + 1),
        )
      : undefined);

  /** A pair of the x and y axes, in the order of a horizontal chart if it is one. */
  const place = (x: unknown, y: unknown): unknown[] => (horizontal ? [y, x] : [x, y]);
  const mainAxis = horizontal ? 'yAxis' : 'xAxis';
  const valueAxis = horizontal ? 'xAxis' : 'yAxis';
  const valueAxisIndex = horizontal ? 'xAxisIndex' : 'yAxisIndex';

  const chrome = buildBaseChartChrome(palette, {
    title: input.title,
    subtitle: input.subtitle,
    showLegend,
    animations: input.animations,
    width: input.width,
  });
  chrome['tooltip'] = {
    ...(chrome['tooltip'] as object),
    valueFormatter: (value: unknown) =>
      Array.isArray(value) ? value.map(formatAny).join(', ') : formatAny(value),
  };
  // The marks have their own series, which is not in the legend.
  if (showLegend) {
    chrome['legend'] = { ...(chrome['legend'] as object), data: input.series.map((s) => s.name) };
  }
  if (input.patterns) chrome['aria'] = { enabled: true, decal: { show: true }, label: { enabled: false } };

  const markAreaData = (input.bands ?? []).map((band, idx) => {
    const color = band.color ?? palette.series[idx % palette.series.length];
    const opacity = band.opacity ?? 0.08;
    return [
      {
        name: band.label,
        [mainAxis]: band.from,
        itemStyle: { color, opacity },
        label: {
          show: true,
          position: 'insideTop',
          distance: 10,
          color: palette.text,
          backgroundColor: palette.surfaceAlt,
          borderColor: color,
          borderWidth: 1,
          borderRadius: 999,
          padding: [4, 10],
          fontFamily: palette.fontBody,
          fontSize: 11,
          fontWeight: 600,
        },
      },
      { [mainAxis]: band.to },
    ];
  });

  const referenceLines = input.referenceLines ?? [];
  const markLineData = referenceLines.map((line) => ({
    [valueAxis]: line.value,
    name: line.label,
    lineStyle: {
      color: line.color ?? palette.textMuted,
      type: line.lineStyle ?? 'dotted',
      width: 1.2,
    },
    label: {
      show: true,
      position: horizontal ? 'insideEndTop' : 'insideStartTop',
      // As text, because ECharts replaces `{b}` in a template.
      formatter: () => line.label,
      color: palette.textMuted,
      fontFamily: palette.fontMono,
      fontSize: 10.5,
    },
  }));

  const annotationPoint = (a: NChartAnnotationConfig, color: string) => ({
    name: a.label,
    coord: place(a.coord[0], a.coord[1]),
    itemStyle: { color: a.color ?? color },
    label: {
      show: true,
      position: 'top',
      distance: 10,
      formatter: a.sublabel ? `{title|${a.label}}\n{sub|${a.sublabel}}` : () => a.label,
      color: palette.text,
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      borderRadius: 10,
      padding: [6, 10],
      rich: {
        title: {
          color: palette.text,
          fontFamily: palette.fontBody,
          fontSize: 11,
          fontWeight: 600,
          lineHeight: 15,
        },
        sub: {
          color: a.color ?? color,
          fontFamily: palette.fontMono,
          fontSize: 10.5,
          lineHeight: 14,
        },
      },
    },
  });
  const markPoint = (annotations: readonly NChartAnnotationConfig[], color: string) => ({
    symbol: 'circle',
    symbolSize: 8,
    data: annotations.map((a) => annotationPoint(a, color)),
  });

  const names = new Set(input.series.map((s) => s.name));
  const annotations = input.annotations ?? [];
  const lastOfStack = new Map<string, number>();
  input.series.forEach((s, idx) => {
    if (s.stack && s.type === 'bar') lastOfStack.set(s.stack, idx);
  });

  const compiledSeries = input.series.map((s, idx) => {
    const color = s.color ?? palette.series[idx % palette.series.length];
    const isArea = s.type === 'area' || Boolean(s.area);
    const baseType = s.type === 'area' ? 'line' : (s.type ?? 'line');
    const matchingAnnotations = annotations.filter(
      (a) => a.seriesName === s.name || (!a.seriesName && idx === 0),
    );
    // In a stack, only its last bar has a rounded end.
    const isEnd = !s.stack || lastOfStack.get(s.stack) === idx;
    const data =
      horizontal && isPairs
        ? s.data.map((item) => {
            const value = valueOf(item);
            const swapped = Array.isArray(value) ? place(value[0], value[1]) : value;
            return isObject(item) ? { ...item, value: swapped } : swapped;
          })
        : [...s.data];

    const seriesObj: Record<string, unknown> = {
      name: s.name,
      type: baseType,
      data,
      smooth: baseType === 'line' ? (s.smooth === false ? false : 0.35) : undefined,
      // One point alone has no line.
      showSymbol: baseType === 'line' ? (s.showSymbol || s.data.length === 1) : undefined,
      symbolSize: baseType === 'scatter' ? 10 : 6,
      stack: s.stack,
      [valueAxisIndex]: s.yAxisIndex === 1 ? 1 : 0,
      sampling: s.sampling,
      emphasis: { focus: 'none' },
      itemStyle: {
        color,
        ...(baseType === 'bar' && isEnd
          ? { borderRadius: horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0] }
          : {}),
      },
      ...(baseType === 'bar' ? { barMaxWidth: s.barMaxWidth ?? 64 } : {}),
      ...(baseType === 'line'
        ? {
            lineStyle: {
              width: 2.2,
              color,
              type: s.lineStyle ?? 'solid',
            },
          }
        : {}),
      ...(isArea
        ? {
            areaStyle: {
              color,
              opacity: 0.14,
            },
          }
        : {}),
      ...(s.showValues
        ? {
            label: {
              show: true,
              position: s.stack ? 'inside' : horizontal ? 'right' : 'top',
              color: s.stack ? '#ffffff' : palette.text,
              fontFamily: palette.fontMono,
              fontSize: 11,
              formatter: ({ value }: { value: unknown }) =>
                formatAny(Array.isArray(value) ? value[horizontal ? 0 : 1] : value),
            },
          }
        : {}),
    };

    if (matchingAnnotations.length > 0) {
      seriesObj['markPoint'] = markPoint(matchingAnnotations, color);
    }
    return seriesObj;
  });

  // The marks stay when the legend hides a series, and their points make the
  // axis reach the reference lines.
  const looseAnnotations = annotations.filter((a) => a.seriesName && !names.has(a.seriesName));
  if (markAreaData.length > 0 || markLineData.length > 0 || looseAnnotations.length > 0) {
    const point = firstPoint(input.series);
    const firstX = categories?.[0] ?? (Array.isArray(point) ? point[0] : undefined);
    compiledSeries.push({
      id: N_CHART_MARKS_ID,
      type: 'line',
      data:
        firstX === undefined ? [] : referenceLines.map((line) => place(firstX, line.value)),
      silent: true,
      animation: false,
      symbol: 'none',
      lineStyle: { opacity: 0 },
      tooltip: { show: false, trigger: 'none' },
      ...(markAreaData.length > 0 ? { markArea: { silent: true, data: markAreaData } } : {}),
      ...(markLineData.length > 0
        ? {
            // An update in the middle of its animation would leave the line cut.
            markLine: { silent: true, symbol: 'none', animation: false, data: markLineData },
          }
        : {}),
      ...(looseAnnotations.length > 0
        ? { markPoint: markPoint(looseAnnotations, palette.textMuted) }
        : {}),
    });
  }

  const hasSecondaryAxis = input.series.some((s) => s.yAxisIndex === 1);
  const hasBars = input.series.some((s) => s.type === 'bar');
  const axisLabel = {
    color: palette.textMuted,
    fontFamily: palette.fontMono,
    fontSize: 11,
    hideOverlap: true,
  };
  const nameTextStyle = { color: palette.textMuted, fontSize: 11 };
  // The name of a vertical axis is above it, and needs its own line.
  const verticalName = horizontal
    ? input.xAxisName
    : (input.yAxisName ?? input.secondaryYAxisName);
  const horizontalName = horizontal ? input.yAxisName : input.xAxisName;

  const categoryAxis = {
    type: xType,
    name: input.xAxisName,
    nameTextStyle,
    data: categories ? [...categories] : undefined,
    ...(xType === 'category' ? { boundaryGap: hasBars } : { scale: true }),
    // The first bar goes at the top.
    ...(horizontal ? { inverse: true } : { nameLocation: 'middle', nameGap: 30 }),
    axisLine: { lineStyle: { color: palette.border } },
    axisTick: { show: false },
    splitLine: { show: false },
    axisLabel: {
      ...axisLabel,
      margin: 10,
      ...(xType === 'value' || xType === 'log' ? { formatter: formatAny } : {}),
    },
  };
  const makeValueAxis = (secondary: boolean) => ({
    type: 'value',
    name: secondary ? input.secondaryYAxisName : input.yAxisName,
    nameTextStyle,
    ...(horizontal ? { nameLocation: 'middle', nameGap: 30 } : {}),
    ...(secondary ? {} : { min: input.yAxisMin, max: input.yAxisMax }),
    splitLine: secondary ? { show: false } : { lineStyle: { color: palette.gridLine } },
    axisLabel: { ...axisLabel, formatter: formatAny },
  });
  const valueAxes = hasSecondaryAxis
    ? [makeValueAxis(false), makeValueAxis(true)]
    : makeValueAxis(false);

  const zoomTarget = horizontal ? { yAxisIndex: 0 } : { xAxisIndex: 0 };
  return {
    ...chrome,
    grid: {
      // The text of an annotation goes above its point, which can be the highest one.
      top:
        (header ? header + 12 : 16) +
        (showLegend ? 32 : 0) +
        (verticalName ? 18 : 0) +
        (annotations.length > 0 ? 36 : 0),
      left: 16,
      right: input.showDataZoom && horizontal ? 56 : hasSecondaryAxis ? 24 : 20,
      bottom: (input.showDataZoom && !horizontal ? 56 : 16) + (horizontalName ? 14 : 0),
      outerBoundsMode: 'same',
      outerBoundsContain: 'axisLabel',
    },
    [mainAxis]: categoryAxis,
    [valueAxis]: valueAxes,
    ...(input.showDataZoom
      ? {
          dataZoom: [
            { type: 'inside', ...zoomTarget, zoomOnMouseWheel: 'ctrl' },
            {
              type: 'slider',
              ...zoomTarget,
              ...(horizontal ? { width: 20, right: 10 } : { height: 20, bottom: 10 }),
              borderColor: palette.border,
              fillerColor: translucent(palette.series[0], 16),
              textStyle: { color: palette.textMuted, fontSize: 10 },
            },
          ],
        }
      : {}),
    series: compiledSeries,
  };
}
