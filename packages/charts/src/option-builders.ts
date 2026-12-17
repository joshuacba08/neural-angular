import type {
  NChartAnnotationConfig,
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
  yAxisName?: string;
  yAxisMin?: number;
  yAxisMax?: number;
  showLegend?: boolean;
  showDataZoom?: boolean;
  animations?: boolean;
  series: readonly NChartSeriesConfig[];
  bands?: readonly NChartBandConfig[];
  annotations?: readonly NChartAnnotationConfig[];
  referenceLines?: readonly NChartReferenceLineConfig[];
}

/**
 * Deeply merges user option overrides onto a base Neural chart option without
 * mutating either object.
 */
export function mergeChartOptions(
  base: Record<string, unknown>,
  overrides?: Record<string, unknown> | null,
): NChartOption {
  if (!overrides) return base;
  const result: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    const existing = result[key];
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      existing &&
      typeof existing === 'object' &&
      !Array.isArray(existing)
    ) {
      result[key] = mergeChartOptions(
        existing as Record<string, unknown>,
        value as Record<string, unknown>,
      );
    } else if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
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
  } = {},
): Record<string, unknown> {
  const hasHeader = Boolean(options.title || options.subtitle);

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
    ...(hasHeader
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
              fontWeight: 600,
            },
            subtextStyle: {
              color: palette.textMuted,
              fontFamily: palette.fontBody,
              fontSize: 12.5,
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
            top: hasHeader ? 54 : 8,
            icon: 'roundRect',
            itemWidth: 12,
            itemHeight: 4,
            itemGap: 16,
            textStyle: {
              color: palette.textMuted,
              fontFamily: palette.fontBody,
              fontSize: 12,
            },
          },
  };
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
  const hasHeader = Boolean(input.title || input.subtitle);
  const showLegend = input.showLegend ?? input.series.length > 1;
  const topOffset = (hasHeader ? 62 : 16) + (showLegend ? 32 : 0);

  const chrome = buildBaseChartChrome(palette, {
    title: input.title,
    subtitle: input.subtitle,
    showLegend,
    animations: input.animations,
  });

  const markAreaData = (input.bands ?? []).map((band, idx) => {
    const color = band.color ?? palette.series[idx % palette.series.length];
    const opacity = band.opacity ?? 0.08;
    return [
      {
        name: band.label,
        xAxis: band.from,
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
      { xAxis: band.to },
    ];
  });

  const markLineData = (input.referenceLines ?? []).map((line) => ({
    yAxis: line.value,
    name: line.label,
    lineStyle: {
      color: line.color ?? palette.textSubtle,
      type: line.lineStyle ?? 'dotted',
      width: 1.2,
    },
    label: {
      show: true,
      position: 'insideStartTop',
      formatter: line.label,
      color: palette.textSubtle,
      fontFamily: palette.fontMono,
      fontSize: 10.5,
    },
  }));

  const compiledSeries = input.series.map((s, idx) => {
    const color = s.color ?? palette.series[idx % palette.series.length];
    const isArea = s.type === 'area' || Boolean(s.area);
    const baseType = s.type === 'area' ? 'line' : (s.type ?? 'line');

    const matchingAnnotations = (input.annotations ?? []).filter(
      (a) => a.seriesName === s.name || (!a.seriesName && idx === 0),
    );

    const seriesObj: Record<string, unknown> = {
      name: s.name,
      type: baseType,
      data: [...s.data],
      smooth: baseType === 'line' ? (s.smooth ?? 0.35) : undefined,
      showSymbol: baseType === 'line' ? (s.showSymbol ?? false) : undefined,
      symbolSize: 6,
      stack: s.stack,
      yAxisIndex: s.yAxisIndex ?? 0,
      sampling: s.sampling,
      itemStyle: {
        color,
        ...(baseType === 'bar' ? { borderRadius: [6, 6, 0, 0] } : {}),
      },
      ...(baseType === 'bar' && s.barMaxWidth ? { barMaxWidth: s.barMaxWidth } : {}),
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
    };

    if (idx === 0 && markAreaData.length > 0) {
      seriesObj['markArea'] = { silent: true, data: markAreaData };
    }
    if (idx === 0 && markLineData.length > 0) {
      seriesObj['markLine'] = { silent: true, symbol: 'none', data: markLineData };
    }
    if (matchingAnnotations.length > 0) {
      seriesObj['markPoint'] = {
        symbol: 'circle',
        symbolSize: 8,
        data: matchingAnnotations.map((a) => ({
          name: a.label,
          coord: a.coord,
          itemStyle: { color: a.color ?? color },
          label: {
            show: true,
            position: 'top',
            distance: 10,
            formatter: a.sublabel ? `{title|${a.label}}\n{sub|${a.sublabel}}` : a.label,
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
        })),
      };
    }

    return seriesObj;
  });

  const hasSecondaryAxis = input.series.some((s) => (s.yAxisIndex ?? 0) === 1);

  return {
    ...chrome,
    grid: {
      top: topOffset,
      left: 16,
      right: hasSecondaryAxis ? 24 : 20,
      bottom: input.showDataZoom ? 56 : 16,
      containLabel: true,
    },
    xAxis: {
      type: input.categories ? 'category' : 'value',
      data: input.categories ? [...input.categories] : undefined,
      boundaryGap: input.series.some((s) => s.type === 'bar'),
      axisLine: { lineStyle: { color: palette.border } },
      axisTick: { show: false },
      axisLabel: {
        color: palette.textSubtle,
        fontFamily: palette.fontMono,
        fontSize: 11,
        margin: 10,
      },
    },
    yAxis: hasSecondaryAxis
      ? [
          {
            type: 'value',
            name: input.yAxisName,
            min: input.yAxisMin,
            max: input.yAxisMax,
            nameTextStyle: { color: palette.textSubtle, fontSize: 11 },
            splitLine: { lineStyle: { color: palette.gridLine } },
            axisLabel: { color: palette.textSubtle, fontFamily: palette.fontMono, fontSize: 11 },
          },
          {
            type: 'value',
            splitLine: { show: false },
            axisLabel: { color: palette.textSubtle, fontFamily: palette.fontMono, fontSize: 11 },
          },
        ]
      : {
          type: 'value',
          name: input.yAxisName,
          min: input.yAxisMin,
          max: input.yAxisMax,
          nameTextStyle: { color: palette.textSubtle, fontSize: 11 },
          splitLine: { lineStyle: { color: palette.gridLine } },
          axisLabel: { color: palette.textSubtle, fontFamily: palette.fontMono, fontSize: 11 },
        },
    ...(input.showDataZoom
      ? {
          dataZoom: [
            { type: 'inside' },
            {
              type: 'slider',
              height: 20,
              bottom: 10,
              borderColor: palette.border,
              fillerColor: 'rgba(123, 92, 246, 0.16)',
              textStyle: { color: palette.textSubtle, fontSize: 10 },
            },
          ],
        }
      : {}),
    series: compiledSeries,
  };
}
