import * as echarts from 'echarts/core';
import {
  BarChart,
  CandlestickChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  PieChart,
  RadarChart,
  ScatterChart,
  TreemapChart,
} from 'echarts/charts';
import {
  AxisPointerComponent,
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  PolarComponent,
  RadarComponent,
  TitleComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components';
import { CanvasRenderer, SVGRenderer } from 'echarts/renderers';
import type { EChartsCoreOption, EChartsType } from 'echarts/core';
import {
  mountChart3D,
  type Chart3DController,
  type Chart3DType,
  type ChartPaletteId,
} from './charts-3d-engine';

const ECHARTS_PALETTES: Record<ChartPaletteId, string[]> = {
  neural: ['#7b5cf6', '#4285f4', '#34a853', '#d946ef', '#06b6d4', '#fbbc05', '#ea4335'],
  emerald: ['#10b981', '#06b6d4', '#34d399', '#38bdf8', '#84cc16', '#14b8a6', '#f59e0b'],
  sunset: ['#f43f5e', '#f97316', '#fbbc05', '#d946ef', '#fb7185', '#a855f7', '#38bdf8'],
  mono: ['#94a3b8', '#818cf8', '#cbd5e1', '#6366f1', '#64748b', '#e2e8f0', '#475569'],
};

const IS_3D_SCENARIO = (id: string): id is Chart3DType =>
  id === '3d-surface' || id === '3d-bar' || id === '3d-globe';

echarts.use([
  LineChart,
  BarChart,
  PieChart,
  GaugeChart,
  ScatterChart,
  RadarChart,
  HeatmapChart,
  TreemapChart,
  CandlestickChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  PolarComponent,
  RadarComponent,
  VisualMapComponent,
  DataZoomComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  AxisPointerComponent,
  SVGRenderer,
  CanvasRenderer,
]);

export type ShowcaseRenderer = 'svg' | 'canvas';
export type ShowcaseTheme = 'dark' | 'light';

interface ThemeTokens {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  border: string;
  grid: string;
  tooltipBg: string;
  tooltipBorder: string;
  purple: string;
  blue: string;
  green: string;
  red: string;
  pink: string;
  cyan: string;
  amber: string;
  fontBody: string;
  fontMono: string;
}

function getTokens(theme: ShowcaseTheme): ThemeTokens {
  if (theme === 'light') {
    return {
      bg: '#ffffff',
      surface: '#ffffff',
      surfaceAlt: '#f4f5fa',
      text: 'rgba(15, 18, 36, 0.92)',
      textMuted: 'rgba(15, 18, 36, 0.68)',
      textSubtle: 'rgba(15, 18, 36, 0.5)',
      border: 'rgba(15, 18, 36, 0.12)',
      grid: 'rgba(15, 18, 36, 0.07)',
      tooltipBg: 'rgba(255, 255, 255, 0.98)',
      tooltipBorder: 'rgba(15, 18, 36, 0.14)',
      purple: '#6741d9',
      blue: '#1a5fd0',
      green: '#137333',
      red: '#b3201c',
      pink: '#a21caf',
      cyan: '#0e7490',
      amber: '#b45309',
      fontBody: '"Plus Jakarta Sans", system-ui, sans-serif',
      fontMono: '"JetBrains Mono", ui-monospace, monospace',
    };
  }
  return {
    bg: '#0c0d16',
    surface: '#11121e',
    surfaceAlt: '#171929',
    text: 'rgba(255, 255, 255, 0.92)',
    textMuted: 'rgba(255, 255, 255, 0.62)',
    textSubtle: 'rgba(255, 255, 255, 0.42)',
    border: 'rgba(255, 255, 255, 0.1)',
    grid: 'rgba(255, 255, 255, 0.06)',
    tooltipBg: 'rgba(14, 15, 26, 0.96)',
    tooltipBorder: 'rgba(255, 255, 255, 0.14)',
    purple: '#8b6cff',
    blue: '#4f8eff',
    green: '#34d399',
    red: '#f87171',
    pink: '#e879f9',
    cyan: '#22d3ee',
    amber: '#fbbf24',
    fontBody: '"Plus Jakarta Sans", system-ui, sans-serif',
    fontMono: '"JetBrains Mono", ui-monospace, monospace',
  };
}

function baseChrome(t: ThemeTokens, title: string, subtitle: string, showLegend = true) {
  return {
    backgroundColor: 'transparent',
    animationDuration: 460,
    animationEasing: 'cubicOut' as const,
    textStyle: { fontFamily: t.fontBody, color: t.text },
    title: {
      text: title,
      subtext: subtitle,
      left: 'center',
      top: 4,
      itemGap: 6,
      textStyle: { color: t.text, fontFamily: t.fontBody, fontSize: 16, fontWeight: 600 },
      subtextStyle: { color: t.textMuted, fontFamily: t.fontBody, fontSize: 12.5 },
    },
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: t.tooltipBg,
      borderColor: t.tooltipBorder,
      borderWidth: 1,
      padding: [10, 12],
      textStyle: { color: t.text, fontFamily: t.fontBody, fontSize: 12 },
      axisPointer: {
        lineStyle: { color: t.border, type: 'dashed' },
        label: {
          backgroundColor: t.surfaceAlt,
          color: t.text,
          borderColor: t.border,
          borderWidth: 1,
          fontFamily: t.fontMono,
          fontSize: 11,
        },
      },
    },
    legend: showLegend
      ? {
          top: 56,
          icon: 'roundRect',
          itemWidth: 12,
          itemHeight: 4,
          itemGap: 18,
          textStyle: { color: t.textMuted, fontFamily: t.fontBody, fontSize: 12 },
        }
      : { show: false },
  };
}

export function buildScenarioOption(
  scenarioId: string,
  theme: ShowcaseTheme,
  tick = 0,
): { primary: EChartsCoreOption; secondary?: EChartsCoreOption } {
  const t = getTokens(theme);
  const delta = (seed: number) => (tick === 0 ? 0 : Math.round(Math.sin(tick * 0.9 + seed) * 7));

  switch (scenarioId) {
    case 'line': {
      const months = [
        'Jan 24', 'Feb 24', 'Mar 24', 'Apr 24', 'May 24', 'Jun 24',
        'Jul 24', 'Aug 24', 'Sep 24', 'Oct 24', 'Nov 24', 'Dec 24',
        'Jan 25', 'Feb 25', 'Mar 25', 'Apr 25', 'May 25',
      ];
      const arr = [100, 108, 114, 122, 134, 141, 139, 152, 165, 184, 205, 222, 241, 267, 258, 288, 314 + delta(1)];
      const act = [100, 102, 108, 115, 120, 127, 132, 140, 146, 154, 163, 174, 185, 196, 198, 211, 224 + delta(2)];
      const ret = [100, 97, 94, 96, 99, 102, 101, 102, 103, 111, 118, 122, 128, 131, 136, 140, 145 + delta(3)];
      const risk = [100, 91, 83, 86, 98, 112, 121, 114, 104, 101, 115, 121, 111, 99, 106, 101, 95 + delta(4)];

      return {
        primary: {
          ...baseChrome(
            t,
            'Release-room health index',
            'Four launch metrics are indexed to 100; shaded windows mark beta, pricing, and enterprise rollout phases.',
          ),
          grid: { top: 96, left: 16, right: 20, bottom: 20, containLabel: true },
          xAxis: {
            type: 'category',
            data: months,
            boundaryGap: false,
            axisLine: { lineStyle: { color: t.border } },
            axisTick: { show: false },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11, margin: 10 },
          },
          yAxis: {
            type: 'value',
            min: 50,
            max: 350,
            splitLine: { lineStyle: { color: t.grid } },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
          },
          series: [
            {
              name: 'Expansion ARR',
              type: 'line',
              smooth: 0.36,
              showSymbol: false,
              data: arr,
              itemStyle: { color: t.purple },
              lineStyle: { width: 2.5, color: t.purple },
              areaStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: theme === 'light' ? 'rgba(103,65,217,0.22)' : 'rgba(139,108,255,0.28)' },
                  { offset: 1, color: 'rgba(139,108,255,0.01)' },
                ]),
              },
              markArea: {
                silent: true,
                data: [
                  [
                    {
                      name: 'Public beta',
                      xAxis: 'May 24',
                      itemStyle: { color: t.cyan, opacity: theme === 'light' ? 0.08 : 0.06 },
                      label: {
                        show: true,
                        position: 'insideTop',
                        distance: 8,
                        color: t.text,
                        backgroundColor: t.surfaceAlt,
                        borderColor: t.cyan,
                        borderWidth: 1,
                        borderRadius: 999,
                        padding: [4, 10],
                        fontSize: 11,
                        fontWeight: 600,
                      },
                    },
                    { xAxis: 'Aug 24' },
                  ],
                  [
                    {
                      name: 'Usage pricing',
                      xAxis: 'Oct 24',
                      itemStyle: { color: t.purple, opacity: theme === 'light' ? 0.08 : 0.06 },
                      label: {
                        show: true,
                        position: 'insideTop',
                        distance: 8,
                        color: t.text,
                        backgroundColor: t.surfaceAlt,
                        borderColor: t.purple,
                        borderWidth: 1,
                        borderRadius: 999,
                        padding: [4, 10],
                        fontSize: 11,
                        fontWeight: 600,
                      },
                    },
                    { xAxis: 'Jan 25' },
                  ],
                  [
                    {
                      name: 'Enterprise rollout',
                      xAxis: 'Feb 25',
                      itemStyle: { color: t.blue, opacity: theme === 'light' ? 0.08 : 0.06 },
                      label: {
                        show: true,
                        position: 'insideTop',
                        distance: 8,
                        color: t.text,
                        backgroundColor: t.surfaceAlt,
                        borderColor: t.blue,
                        borderWidth: 1,
                        borderRadius: 999,
                        padding: [4, 10],
                        fontSize: 11,
                        fontWeight: 600,
                      },
                    },
                    { xAxis: 'May 25' },
                  ],
                ],
              },
              markLine: {
                silent: true,
                symbol: 'none',
                data: [
                  {
                    yAxis: 100,
                    lineStyle: { color: t.textSubtle, type: 'dotted', width: 1.2 },
                    label: {
                      show: true,
                      position: 'insideStartTop',
                      formatter: 'Indexed baseline (100)',
                      color: t.textSubtle,
                      fontFamily: t.fontMono,
                      fontSize: 10.5,
                    },
                  },
                ],
              },
              markPoint: {
                symbol: 'circle',
                symbolSize: 8,
                data: [
                  {
                    coord: ['Nov 24', 205],
                    itemStyle: { color: t.purple },
                    label: {
                      show: true,
                      position: 'top',
                      distance: 10,
                      formatter: '{t|Pricing lift}\n{s|+105 pts}',
                      backgroundColor: t.tooltipBg,
                      borderColor: t.tooltipBorder,
                      borderWidth: 1,
                      borderRadius: 10,
                      padding: [6, 10],
                      rich: {
                        t: { color: t.text, fontSize: 11, fontWeight: 600, lineHeight: 15 },
                        s: { color: t.purple, fontFamily: t.fontMono, fontSize: 10.5, lineHeight: 14 },
                      },
                    },
                  },
                ],
              },
            },
            {
              name: 'Activation rate',
              type: 'line',
              smooth: 0.36,
              showSymbol: false,
              data: act,
              itemStyle: { color: t.blue },
              lineStyle: { width: 2.2, color: t.blue },
            },
            {
              name: 'Week 8 retention',
              type: 'line',
              smooth: 0.36,
              showSymbol: false,
              data: ret,
              itemStyle: { color: t.green },
              lineStyle: { width: 2, type: 'dashed', color: t.green },
            },
            {
              name: 'Support risk',
              type: 'line',
              smooth: 0.36,
              showSymbol: false,
              data: risk,
              itemStyle: { color: t.red },
              lineStyle: { width: 1.8, type: 'dotted', color: t.red },
              markPoint: {
                symbol: 'circle',
                symbolSize: 7,
                data: [
                  {
                    coord: ['Feb 25', 99],
                    itemStyle: { color: t.red },
                    label: {
                      show: true,
                      position: 'bottom',
                      distance: 10,
                      formatter: '{t|Risk burn cooling}\n{s|99 index}',
                      backgroundColor: t.tooltipBg,
                      borderColor: t.tooltipBorder,
                      borderWidth: 1,
                      borderRadius: 10,
                      padding: [6, 10],
                      rich: {
                        t: { color: t.text, fontSize: 11, fontWeight: 600, lineHeight: 15 },
                        s: { color: t.red, fontFamily: t.fontMono, fontSize: 10.5, lineHeight: 14 },
                      },
                    },
                  },
                ],
              },
            },
          ],
        },
      };
    }

    case 'range-area': {
      const hours = ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];
      const low = [16, 15, 14, 17, 22, 28, 31, 34, 32, 29, 24, 19];
      const spread = [12, 11, 10, 14, 21, 26, 28, 33, 29, 24, 18, 14 + Math.abs(delta(2))];
      const median = low.map((l, i) => l + Math.round(spread[i] * 0.45));
      return {
        primary: {
          ...baseChrome(t, 'Model latency P50–P95 confidence envelope', 'Hourly edge inference latency (ms) showing lower floor, P95 spread, and median trajectory.'),
          grid: { top: 96, left: 16, right: 20, bottom: 20, containLabel: true },
          xAxis: {
            type: 'category',
            data: hours,
            boundaryGap: false,
            axisLine: { lineStyle: { color: t.border } },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
          },
          yAxis: {
            type: 'value',
            name: 'ms',
            nameTextStyle: { color: t.textSubtle },
            splitLine: { lineStyle: { color: t.grid } },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
          },
          series: [
            {
              name: 'P10 Floor',
              type: 'line',
              stack: 'band',
              smooth: 0.4,
              showSymbol: false,
              lineStyle: { opacity: 0 },
              areaStyle: { opacity: 0 },
              data: low,
            },
            {
              name: 'P10–P95 Envelope',
              type: 'line',
              stack: 'band',
              smooth: 0.4,
              showSymbol: false,
              itemStyle: { color: t.cyan },
              lineStyle: { width: 1.2, color: t.cyan, opacity: 0.5 },
              areaStyle: { color: t.cyan, opacity: theme === 'light' ? 0.16 : 0.2 },
              data: spread,
            },
            {
              name: 'P50 Median',
              type: 'line',
              smooth: 0.4,
              showSymbol: true,
              symbolSize: 6,
              itemStyle: { color: t.blue },
              lineStyle: { width: 2.6, color: t.blue },
              data: median,
            },
          ],
        },
      };
    }

    case 'bar': {
      const regions = ['iad1 (US East)', 'sfo1 (US West)', 'fra1 (Frankfurt)', 'lhr1 (London)', 'hnd1 (Tokyo)', 'gru1 (São Paulo)'];
      return {
        primary: {
          ...baseChrome(t, 'Edge cache hit volume by region', 'Millions of requests served across static prerender, SWR cache, and dynamic SSR.'),
          grid: { top: 96, left: 16, right: 20, bottom: 20, containLabel: true },
          tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.text } },
          xAxis: {
            type: 'category',
            data: regions,
            axisLine: { lineStyle: { color: t.border } },
            axisTick: { show: false },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
          },
          yAxis: {
            type: 'value',
            name: 'Req (M)',
            nameTextStyle: { color: t.textSubtle },
            splitLine: { lineStyle: { color: t.grid } },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
          },
          series: [
            { name: 'Prerendered', type: 'bar', barMaxWidth: 20, itemStyle: { color: t.purple, borderRadius: [6, 6, 0, 0] }, data: [48, 39, 44, 34, 41, 22] },
            { name: 'SWR Cache', type: 'bar', barMaxWidth: 20, itemStyle: { color: t.blue, borderRadius: [6, 6, 0, 0] }, data: [34, 29, 31, 25, 36, 17] },
            { name: 'Dynamic SSR', type: 'bar', barMaxWidth: 20, itemStyle: { color: t.green, borderRadius: [6, 6, 0, 0] }, data: [14, 12, 16, 11, 13, 9] },
          ],
        },
      };
    }

    case 'waterfall': {
      const steps = ['Opening ARR', 'New Logos', 'Expansion', 'Reactivation', 'Contraction', 'Churn', 'Ending ARR'];
      return {
        primary: {
          ...baseChrome(t, 'Quarterly ARR bridge ($k)', 'Step-by-step variance from Q1 opening ARR to closing run rate.'),
          grid: { top: 96, left: 16, right: 20, bottom: 20, containLabel: true },
          xAxis: {
            type: 'category',
            data: steps,
            axisLine: { lineStyle: { color: t.border } },
            axisTick: { show: false },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
          },
          yAxis: {
            type: 'value',
            splitLine: { lineStyle: { color: t.grid } },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11, formatter: '${value}k' },
          },
          series: [
            {
              name: 'Offset',
              type: 'bar',
              stack: 'wf',
              silent: true,
              itemStyle: { color: 'transparent' },
              data: [0, 420, 560, 650, 645, 610, 0],
            },
            {
              name: 'Positive / Total',
              type: 'bar',
              stack: 'wf',
              barMaxWidth: 38,
              itemStyle: { borderRadius: [6, 6, 6, 6] },
              label: { show: true, position: 'top', color: t.text, fontFamily: t.fontMono, fontSize: 11 },
              data: [
                { value: 420, itemStyle: { color: t.blue } },
                { value: 140, itemStyle: { color: t.green } },
                { value: 90, itemStyle: { color: t.green } },
                { value: 25, itemStyle: { color: t.cyan } },
                '-',
                '-',
                { value: 610, itemStyle: { color: t.purple } },
              ],
            },
            {
              name: 'Reduction',
              type: 'bar',
              stack: 'wf',
              barMaxWidth: 38,
              itemStyle: { color: t.red, borderRadius: [6, 6, 6, 6] },
              label: { show: true, position: 'bottom', color: t.red, fontFamily: t.fontMono, fontSize: 11, formatter: '-${c}k' },
              data: ['-', '-', '-', '-', 30, 35, '-'],
            },
          ],
        },
      };
    }

    case 'pie': {
      return {
        primary: {
          ...baseChrome(t, 'Inference token mix by workload', 'Share of monthly 4.8B tokens across agent orchestration, RAG, codegen, and vision.'),
          tooltip: { trigger: 'item', backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.text }, formatter: '{b}: <b>{c}M</b> ({d}%)' },
          series: [
            {
              name: 'Tokens',
              type: 'pie',
              radius: ['46%', '72%'],
              center: ['50%', '58%'],
              itemStyle: { borderRadius: 8, borderColor: t.surface, borderWidth: 3 },
              label: { color: t.textMuted, fontFamily: t.fontBody, fontSize: 12, formatter: '{b}\n{d}%' },
              data: [
                { value: 1680, name: 'Agent Flows', itemStyle: { color: t.purple } },
                { value: 1240, name: 'RAG Retrieval', itemStyle: { color: t.blue } },
                { value: 980, name: 'Code Generation', itemStyle: { color: t.cyan } },
                { value: 560, name: 'Vision & Media', itemStyle: { color: t.pink } },
                { value: 340, name: 'Eval & Canary', itemStyle: { color: t.green } },
              ],
            },
          ],
        },
      };
    }

    case 'gauge': {
      const slo = Number((99.94 + delta(1) * 0.005).toFixed(2));
      const gpu = Math.min(98, Math.max(40, 74 + delta(2)));
      const cache = Math.min(99, Math.max(70, 91 + delta(3)));
      const makeGauge = (name: string, val: number, cx: string, color: string, unit: string) => ({
        type: 'gauge',
        center: [cx, '60%'],
        radius: '58%',
        startAngle: 215,
        endAngle: -35,
        min: 0,
        max: 100,
        progress: { show: true, width: 12, roundCap: true, itemStyle: { color } },
        axisLine: { roundCap: true, lineStyle: { width: 12, color: [[1, t.grid]] } },
        pointer: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        title: { offsetCenter: [0, '36%'], color: t.textMuted, fontSize: 12, fontFamily: t.fontBody },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, '2%'],
          fontSize: 22,
          fontWeight: 700,
          fontFamily: t.fontMono,
          color: t.text,
          formatter: `{value}${unit}`,
        },
        data: [{ value: val, name }],
      });
      return {
        primary: {
          ...baseChrome(t, 'Edge cluster SLO & saturation gauges', 'Live availability, GPU utilization, and CDN SWR cache hit ratio.', false),
          tooltip: { trigger: 'item', backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.text } },
          series: [
            makeGauge('Availability SLO', slo, '20%', t.green, '%'),
            makeGauge('GPU Saturation', gpu, '50%', t.purple, '%'),
            makeGauge('Cache Hit Ratio', cache, '80%', t.blue, '%'),
          ],
        },
      };
    }

    case 'scatter': {
      return {
        primary: {
          ...baseChrome(t, 'Model quality vs. P95 latency frontier', 'Bubble area represents cost per 1M output tokens across edge, balanced, and reasoning tiers.'),
          grid: { top: 96, left: 20, right: 24, bottom: 24, containLabel: true },
          tooltip: {
            trigger: 'item',
            backgroundColor: t.tooltipBg,
            borderColor: t.tooltipBorder,
            textStyle: { color: t.text },
            formatter: (p: { seriesName?: string; data?: [number, number, number, string] }) =>
              `<b>${p.data?.[3] ?? p.seriesName}</b><br/>Latency: ${p.data?.[0]} ms<br/>Quality: ${p.data?.[1]}/100<br/>Cost: $${p.data?.[2]}/1M`,
          },
          xAxis: {
            type: 'value',
            name: 'P95 Latency (ms)',
            nameLocation: 'middle',
            nameGap: 26,
            nameTextStyle: { color: t.textSubtle },
            splitLine: { lineStyle: { color: t.grid } },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
          },
          yAxis: {
            type: 'value',
            min: 60,
            max: 100,
            name: 'Quality',
            nameTextStyle: { color: t.textSubtle },
            splitLine: { lineStyle: { color: t.grid } },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
          },
          series: [
            {
              name: 'Edge Fast',
              type: 'scatter',
              itemStyle: { color: t.green, opacity: 0.85 },
              symbolSize: (d: number[]) => Math.max(12, d[2] * 4),
              data: [
                [120, 76, 1.2, 'Flash-Lite'],
                [185, 82, 2.0, 'Edge-8B'],
                [240, 86, 2.8, 'Flash-v2'],
              ],
            },
            {
              name: 'Balanced',
              type: 'scatter',
              itemStyle: { color: t.blue, opacity: 0.85 },
              symbolSize: (d: number[]) => Math.max(14, d[2] * 3.4),
              data: [
                [380, 90, 4.5, 'Core-70B'],
                [460, 92, 5.5, 'Pro-Standard'],
                [520, 93, 6.2, 'Vision-Pro'],
              ],
            },
            {
              name: 'Deep Reasoning',
              type: 'scatter',
              itemStyle: { color: t.purple, opacity: 0.85 },
              symbolSize: (d: number[]) => Math.max(16, d[2] * 2.5),
              data: [
                [740, 96, 11.0, 'Reasoner-R1'],
                [890, 98, 14.5, 'Frontier-Ultra'],
              ],
            },
          ],
        },
      };
    }

    case 'radar': {
      return {
        primary: {
          ...baseChrome(t, 'Framework benchmark scorecard', 'Six-axis production audit comparing Neural Angular SSR against legacy SPA setups.'),
          tooltip: { trigger: 'item', backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.text } },
          radar: {
            center: ['50%', '58%'],
            radius: '62%',
            axisName: { color: t.textMuted, fontFamily: t.fontBody, fontSize: 12 },
            splitLine: { lineStyle: { color: t.grid } },
            splitArea: { areaStyle: { color: ['transparent', theme === 'light' ? 'rgba(15,18,36,0.02)' : 'rgba(255,255,255,0.015)'] } },
            axisLine: { lineStyle: { color: t.border } },
            indicator: [
              { name: 'SSR TTFB', max: 100 },
              { name: 'Hydration', max: 100 },
              { name: 'Security (T1–T14)', max: 100 },
              { name: 'Accessibility', max: 100 },
              { name: 'Bundle Size', max: 100 },
              { name: 'Signals DX', max: 100 },
            ],
          },
          series: [
            {
              type: 'radar',
              data: [
                {
                  name: 'Neural Angular 22',
                  value: [94, 96, 98, 92, 89, 95],
                  itemStyle: { color: t.purple },
                  lineStyle: { width: 2.2, color: t.purple },
                  areaStyle: { color: t.purple, opacity: 0.22 },
                },
                {
                  name: 'Legacy SPA Baseline',
                  value: [58, 62, 64, 71, 56, 68],
                  itemStyle: { color: t.cyan },
                  lineStyle: { width: 1.8, type: 'dashed', color: t.cyan },
                  areaStyle: { color: t.cyan, opacity: 0.1 },
                },
              ],
            },
          ],
        },
      };
    }

    case 'polar': {
      const hours = ['00h', '02h', '04h', '06h', '08h', '10h', '12h', '14h', '16h', '18h', '20h', '22h'];
      return {
        primary: {
          ...baseChrome(t, '24-hour global request clock', 'Stacked radial traffic intensity across Americas, EMEA, and APAC (UTC).'),
          tooltip: { trigger: 'item', backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.text } },
          polar: { center: ['50%', '58%'], radius: ['18%', '68%'] },
          angleAxis: {
            type: 'category',
            data: hours,
            axisLine: { lineStyle: { color: t.border } },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
          },
          radiusAxis: {
            splitLine: { lineStyle: { color: t.grid } },
            axisLabel: { show: false },
          },
          series: [
            { name: 'Americas', type: 'bar', coordinateSystem: 'polar', stack: 'geo', itemStyle: { color: t.purple }, data: [22, 16, 12, 10, 14, 24, 42, 62, 74, 78, 64, 40] },
            { name: 'EMEA', type: 'bar', coordinateSystem: 'polar', stack: 'geo', itemStyle: { color: t.blue }, data: [14, 12, 18, 34, 58, 68, 64, 52, 42, 30, 22, 16] },
            { name: 'APAC', type: 'bar', coordinateSystem: 'polar', stack: 'geo', itemStyle: { color: t.cyan }, data: [44, 58, 66, 54, 40, 26, 18, 14, 12, 16, 26, 36] },
          ],
        },
      };
    }

    case 'heatmap': {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const slots = ['00h', '03h', '06h', '09h', '12h', '15h', '18h', '21h'];
      const data: [number, number, number][] = [];
      for (let y = 0; y < days.length; y++) {
        for (let x = 0; x < slots.length; x++) {
          const peak = y < 5 && x >= 3 && x <= 6 ? 48 : 16;
          const v = Math.round(peak + ((x * 13 + y * 19) % 34));
          data.push([x, y, v]);
        }
      }
      return {
        primary: {
          ...baseChrome(t, 'Canary probe throughput (Day × Hour)', 'Continuous heatmap matrix across a 7-day verification window.', false),
          tooltip: {
            trigger: 'item',
            backgroundColor: t.tooltipBg,
            borderColor: t.tooltipBorder,
            textStyle: { color: t.text },
            formatter: (p: { value?: [number, number, number] }) =>
              `${days[p.value?.[1] ?? 0]} · ${slots[p.value?.[0] ?? 0]}: <b>${p.value?.[2]}k probes</b>`,
          },
          grid: { top: 76, left: 20, right: 20, bottom: 56, containLabel: true },
          xAxis: { type: 'category', data: slots, splitArea: { show: false }, axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 } },
          yAxis: { type: 'category', data: days, splitArea: { show: false }, axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 } },
          visualMap: {
            min: 15,
            max: 85,
            calculable: true,
            orient: 'horizontal',
            left: 'center',
            bottom: 8,
            textStyle: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 10.5 },
            inRange: {
              color: theme === 'light'
                ? ['#eef2ff', '#a5b4fc', '#6366f1', '#4f46e5', '#312e81']
                : ['#14162b', '#27306b', '#4263eb', '#7b5cf6', '#d946ef'],
            },
          },
          series: [
            {
              name: 'Probes',
              type: 'heatmap',
              data,
              itemStyle: { borderRadius: 6, borderColor: t.surface, borderWidth: 3 },
              label: { show: true, color: theme === 'light' ? '#0f1224' : 'rgba(255,255,255,0.88)', fontFamily: t.fontMono, fontSize: 10.5 },
            },
          ],
        },
      };
    }

    case 'treemap': {
      return {
        primary: {
          ...baseChrome(t, 'Production bundle footprint (KB gzip)', 'Click any module to drill down into sub-packages.', false),
          tooltip: { trigger: 'item', backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, textStyle: { color: t.text }, formatter: '{b}: <b>{c} KB</b> gzip' },
          series: [
            {
              type: 'treemap',
              top: 66,
              bottom: 18,
              left: 16,
              right: 16,
              roam: false,
              breadcrumb: {
                show: true,
                bottom: 0,
                itemStyle: { color: t.surfaceAlt, borderColor: t.border, textStyle: { color: t.text, fontFamily: t.fontMono, fontSize: 11 } },
              },
              label: { show: true, fontFamily: t.fontBody, fontSize: 12, fontWeight: 600 },
              itemStyle: { borderColor: t.surface, borderWidth: 3, gapWidth: 3, borderRadius: 8 },
              data: [
                {
                  name: '@angular/core + router',
                  value: 44,
                  itemStyle: { color: t.blue },
                  children: [
                    { name: 'signals + runtime', value: 26 },
                    { name: 'router + hydration', value: 18 },
                  ],
                },
                {
                  name: '@neuralangular/angular-ui',
                  value: 31,
                  itemStyle: { color: t.purple },
                  children: [
                    { name: 'forms + CVA', value: 14 },
                    { name: 'overlays + CDK', value: 11 },
                    { name: 'tokens + layout', value: 6 },
                  ],
                },
                {
                  name: '@neuralangular/angular-charts',
                  value: 24,
                  itemStyle: { color: t.cyan },
                  children: [
                    { name: 'echarts/core + svg', value: 18 },
                    { name: 'theme + builders', value: 6 },
                  ],
                },
                {
                  name: '@neuralangular/angular-flow',
                  value: 15,
                  itemStyle: { color: t.green },
                  children: [
                    { name: 'geometry core', value: 7 },
                    { name: 'canvas + ports', value: 8 },
                  ],
                },
              ],
            },
          ],
        },
      };
    }

    case 'candlestick': {
      const dates = ['01-06', '01-07', '01-08', '01-09', '01-10', '01-13', '01-14', '01-15', '01-16', '01-17', '01-20', '01-21', '01-22', '01-23'];
      const ohlc = [
        [118, 124, 115, 127],
        [124, 121, 118, 128],
        [121, 130, 119, 133],
        [130, 136, 128, 139],
        [136, 132, 129, 140],
        [132, 141, 130, 144],
        [141, 147, 138, 151],
        [147, 143, 140, 150],
        [143, 152, 141, 156],
        [152, 158, 149, 161],
        [158, 154, 150, 162],
        [154, 163, 152, 167],
        [163, 169, 160, 173],
        [169, 174, 166, 178],
      ];
      const ma5 = ohlc.map((_, idx) => {
        const start = Math.max(0, idx - 3);
        const slice = ohlc.slice(start, idx + 1);
        return Number((slice.reduce((a, b) => a + b[1], 0) / slice.length).toFixed(1));
      });
      return {
        primary: {
          ...baseChrome(t, 'Compute spot index (OHLC + MA4)', 'Interactive candlestick with moving average and mousewheel/slider DataZoom.'),
          grid: { top: 96, left: 16, right: 20, bottom: 56, containLabel: true },
          xAxis: {
            type: 'category',
            data: dates,
            axisLine: { lineStyle: { color: t.border } },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
          },
          yAxis: {
            scale: true,
            splitLine: { lineStyle: { color: t.grid } },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
          },
          dataZoom: [
            { type: 'inside', start: 0, end: 100 },
            {
              type: 'slider',
              height: 20,
              bottom: 10,
              borderColor: t.border,
              fillerColor: theme === 'light' ? 'rgba(26,95,208,0.12)' : 'rgba(139,108,255,0.18)',
              textStyle: { color: t.textSubtle, fontSize: 10 },
            },
          ],
          series: [
            {
              name: 'Spot OHLC',
              type: 'candlestick',
              data: ohlc,
              itemStyle: { color: t.green, color0: t.red, borderColor: t.green, borderColor0: t.red },
            },
            {
              name: 'MA4',
              type: 'line',
              smooth: true,
              showSymbol: false,
              lineStyle: { width: 2, color: t.purple },
              itemStyle: { color: t.purple },
              data: ma5,
            },
          ],
        },
      };
    }

    case 'combo': {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
      return {
        primary: {
          ...baseChrome(t, 'Monthly active workspaces vs. net margin %', 'Dual-axis combination pairing volume bars with smooth profitability curve.'),
          grid: { top: 96, left: 16, right: 20, bottom: 20, containLabel: true },
          xAxis: {
            type: 'category',
            data: months,
            axisLine: { lineStyle: { color: t.border } },
            axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
          },
          yAxis: [
            {
              type: 'value',
              name: 'Workspaces',
              nameTextStyle: { color: t.textSubtle },
              splitLine: { lineStyle: { color: t.grid } },
              axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11 },
            },
            {
              type: 'value',
              name: 'Margin %',
              min: 50,
              max: 90,
              nameTextStyle: { color: t.textSubtle },
              splitLine: { show: false },
              axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 11, formatter: '{value}%' },
            },
          ],
          series: [
            { name: 'Active Workspaces', type: 'bar', barMaxWidth: 26, itemStyle: { color: t.blue, borderRadius: [6, 6, 0, 0] }, data: [420, 490, 560, 640, 720, 810, 910, 1020, 1140, 1280] },
            { name: 'Net Margin %', type: 'line', yAxisIndex: 1, smooth: 0.35, symbolSize: 7, itemStyle: { color: t.pink }, lineStyle: { width: 2.5, color: t.pink }, data: [62, 64, 67, 69, 72, 74, 77, 79, 82, 84] },
          ],
        },
      };
    }

    case 'synced':
    default: {
      const timestamps = ['10:00', '10:05', '10:10', '10:15', '10:20', '10:25', '10:30', '10:35', '10:40', '10:45', '10:50', '10:55'];
      const latency = [18, 21, 19, 25, 34, 29, 22, 20, 27, 24, 19, 17 + Math.abs(delta(1))];
      const rps = [1420, 1580, 1510, 1890, 2480, 2210, 1790, 1650, 2090, 1920, 1610, 1520 + delta(2) * 35];
      return {
        primary: {
          ...baseChrome(t, 'Edge P95 Latency (ms) — hover to sync both charts', '', false),
          grid: { top: 44, left: 16, right: 20, bottom: 16, containLabel: true },
          xAxis: { type: 'category', data: timestamps, boundaryGap: false, axisLine: { lineStyle: { color: t.border } }, axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 10.5 } },
          yAxis: { type: 'value', splitLine: { lineStyle: { color: t.grid } }, axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 10.5, formatter: '{value}ms' } },
          series: [
            {
              name: 'P95 Latency',
              type: 'line',
              smooth: 0.35,
              itemStyle: { color: t.purple },
              lineStyle: { width: 2.4, color: t.purple },
              areaStyle: { color: t.purple, opacity: 0.14 },
              data: latency,
            },
          ],
        },
        secondary: {
          ...baseChrome(t, 'Cluster Throughput (req/s)', '', false),
          grid: { top: 44, left: 16, right: 20, bottom: 16, containLabel: true },
          xAxis: { type: 'category', data: timestamps, axisLine: { lineStyle: { color: t.border } }, axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 10.5 } },
          yAxis: { type: 'value', splitLine: { lineStyle: { color: t.grid } }, axisLabel: { color: t.textSubtle, fontFamily: t.fontMono, fontSize: 10.5 } },
          series: [
            {
              name: 'Requests / sec',
              type: 'bar',
              barMaxWidth: 24,
              itemStyle: { color: t.cyan, borderRadius: [5, 5, 0, 0] },
              data: rps,
            },
          ],
        },
      };
    }
  }
}

export function mountChartsShowcase(): void {
  const root = document.getElementById('nc-showcase-root');
  if (!root || root.getAttribute('data-mounted') === 'true') return;
  root.setAttribute('data-mounted', 'true');

  const primaryEl = document.getElementById('nc-chart-primary') as HTMLDivElement | null;
  const secondaryEl = document.getElementById('nc-chart-secondary') as HTMLDivElement | null;
  const captionEl = document.getElementById('nc-stage-caption');
  const domBadgeEl = document.getElementById('nc-renderer-dom-badge');
  const codeEl = document.getElementById('nc-code-output');
  const copyBtn = document.getElementById('nc-copy-code');
  const streamBtn = document.getElementById('nc-stream-toggle') as HTMLButtonElement | null;
  const tabBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-nc-scenario]'));
  const rendererBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-nc-renderer]'));
  const sidebarLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-chart-nav-scenario]'));

  if (!primaryEl || !secondaryEl) return;

  const codeMap: Record<string, { caption: string; code: string; supportsStream: boolean }> = {};
  tabBtns.forEach((btn) => {
    const id = btn.getAttribute('data-nc-scenario') || '';
    codeMap[id] = {
      caption: btn.getAttribute('data-nc-caption') || '',
      code: btn.getAttribute('data-nc-code') || '',
      supportsStream: btn.getAttribute('data-nc-stream') === 'true',
    };
  });

  const urlParams = new URLSearchParams(window.location.search);
  const initialScenario = urlParams.get('scenario');
  const initialPalette = urlParams.get('palette');
  const initialRenderer = urlParams.get('renderer');
  const initialStream = urlParams.get('stream') === 'true';

  let activeScenario = initialScenario && codeMap[initialScenario] ? initialScenario : 'line';
  let activeRenderer: ShowcaseRenderer =
    initialRenderer === 'canvas' || initialRenderer === 'svg' ? initialRenderer : 'svg';
  let activePalette: ChartPaletteId =
    initialPalette === 'neural' ||
    initialPalette === 'emerald' ||
    initialPalette === 'sunset' ||
    initialPalette === 'mono'
      ? initialPalette
      : 'neural';
  let autoOrbit3D = true;
  let activeTheme: ShowcaseTheme =
    document.documentElement.getAttribute('data-site-theme') === 'light' ? 'light' : 'dark';
  let streaming = initialStream || IS_3D_SCENARIO(activeScenario);
  let tick = 0;
  let streamTimer: number | null = null;

  const orbitBtn = document.getElementById('nc-3d-orbit-toggle') as HTMLButtonElement | null;
  const resetCamBtn = document.getElementById('nc-3d-reset-cam') as HTMLButtonElement | null;
  const exportPngBtn = document.getElementById('nc-export-png') as HTMLButtonElement | null;
  const exportSvgBtn = document.getElementById('nc-export-svg') as HTMLButtonElement | null;
  const fullscreenBtn = document.getElementById('nc-fullscreen-toggle') as HTMLButtonElement | null;
  const stageCardEl = document.getElementById('nc-stage-card');
  const paletteBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-nc-palette]'));

  let chartA: EChartsType | null = null;
  let chartB: EChartsType | null = null;
  let chart3D: Chart3DController | null = null;
  const gallery3DControllers: Chart3DController[] = [];

  function disposeAll(): void {
    chartA?.dispose();
    chartB?.dispose();
    chart3D?.dispose();
    chartA = null;
    chartB = null;
    chart3D = null;
  }

  function syncUi(): void {
    tabBtns.forEach((btn) => {
      const on = btn.getAttribute('data-nc-scenario') === activeScenario;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    rendererBtns.forEach((btn) => {
      const on = btn.getAttribute('data-nc-renderer') === activeRenderer;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    sidebarLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('data-chart-nav-scenario') === activeScenario);
    });

    const meta = codeMap[activeScenario];
    if (captionEl && meta) captionEl.textContent = meta.caption;
    if (codeEl && meta) {
      codeEl.textContent = meta.code.replace(
        '[renderer]="renderer()"',
        `renderer="${activeRenderer}"`,
      );
    }
    if (domBadgeEl) {
      domBadgeEl.textContent = IS_3D_SCENARIO(activeScenario)
        ? `DOM: <canvas ${chart3D?.backend ?? 'webgl2'} · 60fps>`
        : activeRenderer === 'svg'
          ? 'DOM: <svg>'
          : 'DOM: <canvas>';
    }
    if (streamBtn && meta) {
      streamBtn.hidden = !meta.supportsStream;
      streamBtn.classList.toggle('is-active', streaming && meta.supportsStream);
      streamBtn.textContent = streaming ? '● Streaming live' : 'Simulate live stream';
    }
    const is3D = IS_3D_SCENARIO(activeScenario);
    if (orbitBtn) {
      orbitBtn.hidden = !is3D;
      orbitBtn.classList.toggle('is-active', autoOrbit3D);
      orbitBtn.textContent = autoOrbit3D ? 'Auto-orbit: ON' : 'Auto-orbit: OFF';
    }
    if (resetCamBtn) resetCamBtn.hidden = !is3D;
    if (exportSvgBtn) exportSvgBtn.hidden = is3D || activeRenderer !== 'svg';
    paletteBtns.forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-nc-palette') === activePalette);
    });
  }

  function renderCharts(reinit = false): void {
    if (IS_3D_SCENARIO(activeScenario)) {
      secondaryEl!.hidden = true;
      primaryEl!.style.height = stageCardEl?.classList.contains('is-fullscreen') ? '74vh' : '440px';
      if (!chart3D || reinit) {
        disposeAll();
        chart3D = mountChart3D(primaryEl!, activeScenario, activeTheme, { autoRotate: autoOrbit3D });
      } else {
        chart3D.setType(activeScenario);
        chart3D.setTheme(activeTheme);
      }
      chart3D.setPalette(activePalette);
      chart3D.setAutoRotate(autoOrbit3D);
      chart3D.setStreaming(streaming);
      syncUi();
      return;
    }

    const isSynced = activeScenario === 'synced';
    const isFs = stageCardEl?.classList.contains('is-fullscreen');
    secondaryEl!.hidden = !isSynced;
    primaryEl!.style.height = isSynced ? (isFs ? '36vh' : '220px') : isFs ? '74vh' : '430px';
    secondaryEl!.style.height = isFs ? '34vh' : '210px';

    if (reinit || !chartA || chart3D || (isSynced && !chartB) || (!isSynced && chartB)) {
      disposeAll();
      chartA = echarts.init(primaryEl!, undefined, { renderer: activeRenderer });
      if (isSynced) {
        chartB = echarts.init(secondaryEl!, undefined, { renderer: activeRenderer });
        chartA.group = 'neural-showcase-sync';
        chartB.group = 'neural-showcase-sync';
        echarts.connect('neural-showcase-sync');
      }
    }

    const built = buildScenarioOption(activeScenario, activeTheme, tick);
    const paletteColors = ECHARTS_PALETTES[activePalette];
    chartA.setOption({ ...built.primary, color: paletteColors }, { notMerge: true });
    chartA.resize();
    if (isSynced && chartB && built.secondary) {
      chartB.setOption({ ...built.secondary, color: paletteColors }, { notMerge: true });
      chartB.resize();
    }
    syncUi();
  }

  function stopStream(): void {
    streaming = false;
    chart3D?.setStreaming(false);
    if (streamTimer !== null) {
      window.clearInterval(streamTimer);
      streamTimer = null;
    }
  }

  function selectScenario(id: string): void {
    if (!codeMap[id]) return;
    const prevWasSynced = activeScenario === 'synced';
    const prevWas3D = IS_3D_SCENARIO(activeScenario);
    const nextIs3D = IS_3D_SCENARIO(id);
    activeScenario = id;
    tick = 0;
    if (nextIs3D) {
      streaming = true;
    } else if (!codeMap[id].supportsStream) {
      stopStream();
    }
    const stageCard = root?.querySelector('.nc-stage-card');
    if (stageCard) {
      stageCard.classList.remove('is-switching');
      void (stageCard as HTMLElement).offsetWidth;
      stageCard.classList.add('is-switching');
    }
    renderCharts(prevWasSynced !== (id === 'synced') || prevWas3D !== nextIs3D);
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-nc-scenario');
      if (id) selectScenario(id);
    });
  });

  sidebarLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('data-chart-nav-scenario');
      if (id && window.location.pathname.replace(/\/$/, '') === '/charts') {
        e.preventDefault();
        selectScenario(id);
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  rendererBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-nc-renderer');
      if (next !== 'svg' && next !== 'canvas') return;
      if (next === activeRenderer) return;
      activeRenderer = next;
      renderCharts(true);
    });
  });

  streamBtn?.addEventListener('click', () => {
    if (streaming) {
      stopStream();
      syncUi();
      return;
    }
    streaming = true;
    chart3D?.setStreaming(true);
    syncUi();
    if (!IS_3D_SCENARIO(activeScenario)) {
      streamTimer = window.setInterval(() => {
        tick += 1;
        renderCharts(false);
      }, 1400);
    }
  });

  copyBtn?.addEventListener('click', () => {
    const text = codeEl?.textContent || '';
    navigator.clipboard?.writeText(text).then(() => {
      (window as unknown as { __neuralShowToast?: (m: string) => void }).__neuralShowToast?.(
        'Copied Angular chart snippet!',
      );
    });
  });

  // Advanced controls: Palette switcher, 3D orbit/camera reset, PNG/SVG export, Fullscreen
  paletteBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-nc-palette') as ChartPaletteId | null;
      if (!next || next === activePalette) return;
      activePalette = next;
      gallery3DControllers.forEach((ctrl) => ctrl.setPalette(activePalette));
      renderCharts(false);
    });
  });

  orbitBtn?.addEventListener('click', () => {
    autoOrbit3D = !autoOrbit3D;
    chart3D?.setAutoRotate(autoOrbit3D);
    syncUi();
  });

  resetCamBtn?.addEventListener('click', () => {
    chart3D?.resetCamera();
    (window as unknown as { __neuralShowToast?: (m: string) => void }).__neuralShowToast?.(
      '3D camera reset to default orbit',
    );
  });

  function triggerDownload(href: string, filename: string): void {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    link.click();
  }

  exportPngBtn?.addEventListener('click', () => {
    if (chart3D) {
      triggerDownload(chart3D.getCanvas().toDataURL('image/png'), `neural-${activeScenario}.png`);
      (window as unknown as { __neuralShowToast?: (m: string) => void }).__neuralShowToast?.(
        `Exported neural-${activeScenario}.png`,
      );
      return;
    }
    if (chartA) {
      const dataUrl = chartA.getDataURL({
        type: 'png',
        pixelRatio: 2,
        backgroundColor: activeTheme === 'light' ? '#ffffff' : '#0a0b16',
      });
      triggerDownload(dataUrl, `neural-${activeScenario}.png`);
      (window as unknown as { __neuralShowToast?: (m: string) => void }).__neuralShowToast?.(
        `Exported neural-${activeScenario}.png (2x)`,
      );
    }
  });

  exportSvgBtn?.addEventListener('click', () => {
    const svgEl = primaryEl?.querySelector('svg');
    if (!svgEl) return;
    const blob = new Blob([svgEl.outerHTML], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `neural-${activeScenario}.svg`);
    URL.revokeObjectURL(url);
    (window as unknown as { __neuralShowToast?: (m: string) => void }).__neuralShowToast?.(
      `Exported neural-${activeScenario}.svg`,
    );
  });

  function setFullscreen(open: boolean): void {
    if (!stageCardEl) return;
    stageCardEl.classList.toggle('is-fullscreen', open);
    if (fullscreenBtn) fullscreenBtn.textContent = open ? 'Exit' : 'Expand';
    renderCharts(false);
    window.setTimeout(() => {
      chartA?.resize();
      chartB?.resize();
      chart3D?.resize();
    }, 60);
  }

  fullscreenBtn?.addEventListener('click', () => {
    setFullscreen(!stageCardEl?.classList.contains('is-fullscreen'));
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && stageCardEl?.classList.contains('is-fullscreen')) {
      setFullscreen(false);
    }
  });

  // Mount the 3-card live 3D showcase gallery
  document.querySelectorAll<HTMLElement>('[data-nc-3d-stage]').forEach((stageEl) => {
    const type = stageEl.getAttribute('data-nc-3d-stage');
    if (type && IS_3D_SCENARIO(type)) {
      gallery3DControllers.push(mountChart3D(stageEl, type, activeTheme, { compact: true, autoRotate: true }));
    }
  });

  document.querySelectorAll<HTMLButtonElement>('[data-nc-open-3d]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-nc-open-3d');
      if (id) {
        selectScenario(id);
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Production Workload Blueprints: category filter, full preset loader, and Angular snippet copy
  const wlFilters = document.getElementById('nc-wl-filters');
  const wlCards = Array.from(document.querySelectorAll<HTMLElement>('#nc-cases-grid .nc-case-card'));
  wlFilters?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement)?.closest<HTMLButtonElement>('[data-wl-filter]');
    if (!btn) return;
    const filter = btn.getAttribute('data-wl-filter') || 'all';
    wlFilters.querySelectorAll('.nc-wl-filter').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    wlCards.forEach((card) => {
      const match = filter === 'all' || card.getAttribute('data-wl-cat') === filter;
      card.hidden = !match;
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-nc-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const spec = btn.getAttribute('data-nc-preset');
      if (!spec) return;
      const [scenarioId, pal, rend, streamFlag] = spec.split('|');
      if (pal === 'neural' || pal === 'emerald' || pal === 'sunset' || pal === 'mono') {
        activePalette = pal;
        gallery3DControllers.forEach((ctrl) => ctrl.setPalette(activePalette));
      }
      if (rend === 'svg' || rend === 'canvas') {
        activeRenderer = rend;
      }
      if (scenarioId && codeMap[scenarioId]) {
        selectScenario(scenarioId);
        if (streamFlag === 'true' && codeMap[scenarioId].supportsStream && !streaming) {
          streaming = true;
          chart3D?.setStreaming(true);
          if (!IS_3D_SCENARIO(scenarioId)) {
            streamTimer = window.setInterval(() => {
              tick += 1;
              renderCharts(false);
            }, 1400);
          }
          syncUi();
        }
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
        (window as unknown as { __neuralShowToast?: (m: string) => void }).__neuralShowToast?.(
          `Loaded preset: ${scenarioId.toUpperCase()} · ${activePalette} · ${activeRenderer.toUpperCase()}`,
        );
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-wl-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const snippet = btn.getAttribute('data-wl-copy') || '';
      navigator.clipboard?.writeText(snippet).then(() => {
        (window as unknown as { __neuralShowToast?: (m: string) => void }).__neuralShowToast?.(
          'Copied Angular dashboard blueprint!',
        );
      });
    });
  });

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          chartA?.resize();
          chartB?.resize();
          chart3D?.resize();
          gallery3DControllers.forEach((ctrl) => ctrl.resize());
        })
      : null;
  resizeObserver?.observe(primaryEl);

  new MutationObserver(() => {
    const nextTheme: ShowcaseTheme =
      document.documentElement.getAttribute('data-site-theme') === 'light' ? 'light' : 'dark';
    if (nextTheme !== activeTheme) {
      activeTheme = nextTheme;
      gallery3DControllers.forEach((ctrl) => ctrl.setTheme(activeTheme));
      renderCharts(false);
    }
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-site-theme'],
  });

  // Staggered scroll-reveal entrances for 3D cards, workload cards, and pillars
  const revealTargets = Array.from(
    document.querySelectorAll<HTMLElement>('.nc-3d-card, .nc-case-card, .nc-pillar'),
  );
  revealTargets.forEach((el, idx) => {
    el.classList.add('nc-reveal');
    el.setAttribute('data-reveal-delay', String(idx % 3));
  });
  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  }

  renderCharts(true);
}
