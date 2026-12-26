import type { NChartPalette, NChartPalettePreset, NChartResolvedTheme } from './types.js';

export const NEURAL_CHART_PRESET_SERIES: Record<
  NChartPalettePreset,
  Record<NChartResolvedTheme, readonly string[]>
> = {
  neural: {
    dark: ['#7b5cf6', '#4285f4', '#34a853', '#ea4335', '#d946ef', '#06b6d4', '#fbbc05'],
    light: ['#6741d9', '#1a5fd0', '#137333', '#b3201c', '#a21caf', '#0e7490', '#8a5300'],
  },
  ocean: {
    dark: ['#38bdf8', '#0ea5e9', '#2563eb', '#60a5fa', '#22d3ee', '#1d4ed8', '#93c5fd'],
    light: ['#0b3b8c', '#0068b8', '#0095d9', '#29b6f6', '#0369a1', '#0284c7', '#7dd3fc'],
  },
  emerald: {
    dark: ['#34d399', '#10b981', '#14b8a6', '#22d3ee', '#059669', '#6ee7b7', '#2dd4bf'],
    light: ['#065f46', '#047857', '#0d9488', '#10b981', '#0f766e', '#14b8a6', '#34d399'],
  },
};

export const NEURAL_CHART_DARK_PALETTE: NChartPalette = {
  canvas: '#06060e',
  surface: '#0f0f1c',
  surfaceAlt: '#141426',
  text: 'rgba(255, 255, 255, 0.92)',
  textMuted: 'rgba(255, 255, 255, 0.64)',
  textSubtle: 'rgba(255, 255, 255, 0.54)',
  border: 'rgba(255, 255, 255, 0.1)',
  gridLine: 'rgba(255, 255, 255, 0.06)',
  tooltipBg: 'rgba(15, 15, 28, 0.96)',
  tooltipBorder: 'rgba(255, 255, 255, 0.14)',
  tooltipText: 'rgba(255, 255, 255, 0.94)',
  fontBody: '"Plus Jakarta Sans", system-ui, sans-serif',
  fontMono: '"JetBrains Mono", ui-monospace, monospace',
  series: [
    '#7b5cf6',
    '#4285f4',
    '#34a853',
    '#ea4335',
    '#d946ef',
    '#06b6d4',
    '#fbbc05',
  ],
};

export const NEURAL_CHART_LIGHT_PALETTE: NChartPalette = {
  canvas: '#f4f5fa',
  surface: '#ffffff',
  surfaceAlt: '#f9fafe',
  text: 'rgba(15, 18, 36, 0.92)',
  textMuted: 'rgba(15, 18, 36, 0.72)',
  textSubtle: 'rgba(15, 18, 36, 0.62)',
  border: 'rgba(15, 18, 36, 0.12)',
  gridLine: 'rgba(15, 18, 36, 0.08)',
  tooltipBg: 'rgba(255, 255, 255, 0.98)',
  tooltipBorder: 'rgba(15, 18, 36, 0.14)',
  tooltipText: 'rgba(15, 18, 36, 0.92)',
  fontBody: '"Plus Jakarta Sans", system-ui, sans-serif',
  fontMono: '"JetBrains Mono", ui-monospace, monospace',
  series: [
    '#6741d9',
    '#1a5fd0',
    '#137333',
    '#b3201c',
    '#a21caf',
    '#0e7490',
    '#8a5300',
  ],
};

function readCssVar(style: CSSStyleDeclaration | null, name: string, fallback: string): string {
  if (!style) return fallback;
  const val = style.getPropertyValue(name).trim();
  return val || fallback;
}

/**
 * Resolves the active Neural Angular chart palette from live `--n-*` CSS custom
 * properties when running in the browser, with calibrated SSR/standalone fallbacks.
 * Supports built-in `'neural'`, `'ocean'` (enterprise monochrome blue), and `'emerald'` presets.
 */
export function resolveNeuralChartPalette(
  theme: NChartResolvedTheme,
  host?: HTMLElement | null,
  preset: NChartPalettePreset = 'neural',
): NChartPalette {
  const base = theme === 'light' ? NEURAL_CHART_LIGHT_PALETTE : NEURAL_CHART_DARK_PALETTE;
  const presetSeries = NEURAL_CHART_PRESET_SERIES[preset]?.[theme] ?? base.series;

  if (typeof globalThis.getComputedStyle !== 'function' || !host) {
    return {
      ...base,
      series: presetSeries,
    };
  }

  // A chart with its own theme does not use the colors of the page.
  let probe: HTMLElement | undefined;
  if (detectHostChartTheme(host.ownerDocument, host) !== theme) {
    probe = host.ownerDocument.createElement('span');
    probe.hidden = true;
    probe.setAttribute('data-n-theme', theme);
    host.appendChild(probe);
  }
  const palette = readPalette(globalThis.getComputedStyle(probe ?? host), base, preset, presetSeries);
  probe?.remove();
  return palette;
}

function readPalette(
  style: CSSStyleDeclaration,
  base: NChartPalette,
  preset: NChartPalettePreset,
  presetSeries: readonly string[],
): NChartPalette {
  const primary = readCssVar(style, '--n-color-primary', base.series[1]);
  const secondary = readCssVar(style, '--n-color-secondary', base.series[0]);
  const success = readCssVar(style, '--n-color-success', base.series[2]);
  const danger = readCssVar(style, '--n-color-danger', base.series[3]);
  const tertiary = readCssVar(style, '--n-color-tertiary', base.series[4]);
  const warning = readCssVar(style, '--n-color-warning', base.series[6]);

  return {
    canvas: readCssVar(style, '--n-bg-canvas', base.canvas),
    surface: readCssVar(style, '--n-surface-1', base.surface),
    surfaceAlt: readCssVar(style, '--n-surface-2', base.surfaceAlt),
    text: readCssVar(style, '--n-text-1', base.text),
    textMuted: readCssVar(style, '--n-text-2', base.textMuted),
    textSubtle: readCssVar(style, '--n-text-3', base.textSubtle),
    border: readCssVar(style, '--n-border-1', base.border),
    gridLine: readCssVar(style, '--n-border-0', base.gridLine),
    tooltipBg: readCssVar(style, '--n-popover-bg', base.tooltipBg),
    tooltipBorder: readCssVar(style, '--n-border-2', base.tooltipBorder),
    tooltipText: readCssVar(style, '--n-text-1', base.tooltipText),
    fontBody: readCssVar(style, '--n-font-body', base.fontBody),
    fontMono: readCssVar(style, '--n-font-mono', base.fontMono),
    series:
      preset === 'neural'
        ? [secondary, primary, success, danger, tertiary, base.series[5], warning]
        : presetSeries,
  };
}

/**
 * Makes an ECharts theme from a palette. `<n-chart>` uses it, so raw options that
 * set no colors can be read in dark and light mode.
 */
export function buildNeuralEChartsTheme(palette: NChartPalette): Record<string, unknown> {
  const label = { color: palette.textMuted, fontFamily: palette.fontBody };
  const axis = {
    axisLine: { lineStyle: { color: palette.border } },
    axisTick: { lineStyle: { color: palette.border } },
    axisLabel: { color: palette.textMuted, fontFamily: palette.fontMono, fontSize: 11 },
    nameTextStyle: { color: palette.textMuted },
    splitLine: { lineStyle: { color: palette.gridLine } },
    minorSplitLine: { lineStyle: { color: palette.gridLine } },
    splitArea: { areaStyle: { color: ['transparent', palette.surfaceAlt] } },
  };
  const outline = { label: { color: palette.text }, labelLine: { lineStyle: { color: palette.border } } };
  return {
    color: [...palette.series],
    backgroundColor: 'transparent',
    textStyle: { fontFamily: palette.fontBody, color: palette.text },
    title: { textStyle: { color: palette.text }, subtextStyle: { color: palette.textMuted } },
    legend: {
      textStyle: label,
      inactiveColor: palette.textSubtle,
      pageTextStyle: { color: palette.textMuted },
      pageIconColor: palette.textMuted,
      pageIconInactiveColor: palette.border,
    },
    tooltip: {
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      textStyle: { color: palette.tooltipText, fontFamily: palette.fontBody, fontSize: 12 },
      axisPointer: { lineStyle: { color: palette.border }, crossStyle: { color: palette.textMuted } },
    },
    axisPointer: {
      lineStyle: { color: palette.border },
      label: { backgroundColor: palette.surfaceAlt, color: palette.text },
    },
    categoryAxis: axis,
    valueAxis: axis,
    timeAxis: axis,
    logAxis: axis,
    visualMap: { textStyle: label },
    dataZoom: { borderColor: palette.border, textStyle: label },
    radar: {
      axisName: { color: palette.textMuted },
      axisLine: { lineStyle: { color: palette.border } },
      splitLine: { lineStyle: { color: palette.border } },
      splitArea: { areaStyle: { color: ['transparent'] } },
    },
    pie: outline,
    funnel: outline,
    gauge: {
      title: { color: palette.textMuted },
      detail: { color: palette.text },
      axisLabel: { color: palette.textMuted },
      axisLine: { lineStyle: { color: [[1, palette.border]] } },
    },
    candlestick: {
      itemStyle: {
        color: palette.series[2],
        borderColor: palette.series[2],
        color0: palette.series[3],
        borderColor0: palette.series[3],
      },
    },
  };
}

/** Whether a CSS color is light, or `undefined` if it cannot tell. */
function isLightColor(color: string): boolean | undefined {
  const hex = /^#([\da-f]{3,8})$/i.exec(color)?.[1];
  let channels: number[] | undefined;
  if (hex) {
    const size = hex.length < 6 ? 1 : 2;
    channels = [0, 1, 2].map((i) => {
      const part = hex.slice(i * size, (i + 1) * size);
      return parseInt(size === 1 ? part + part : part, 16);
    });
  } else {
    channels = /^rgba?\(([^)]+)\)/i
      .exec(color)?.[1]
      .split(/[\s,/]+/)
      .slice(0, 3)
      .map(Number);
  }
  if (!channels || channels.length < 3 || channels.some(Number.isNaN)) return undefined;
  return 0.299 * channels[0] + 0.587 * channels[1] + 0.114 * channels[2] > 140;
}

const LIGHT_SCOPE = '[data-n-theme="light"], .n-theme-light';

/**
 * Detects whether the nearest ancestor theme scope or document root is in dark or light mode.
 * If nothing says it, the color of the text decides: light text needs a dark theme.
 */
export function detectHostChartTheme(
  doc: Document | null | undefined,
  host?: HTMLElement | null,
): NChartResolvedTheme {
  const scope = findChartThemeScope(host);
  if (scope) return scope.matches(LIGHT_SCOPE) ? 'light' : 'dark';

  const root = doc?.documentElement;
  if (root) {
    const nTheme = root.getAttribute('data-n-theme');
    if (nTheme === 'light' || root.classList.contains('n-theme-light')) return 'light';
    if (nTheme === 'dark' || root.classList.contains('n-theme-dark')) return 'dark';

    const siteTheme = root.getAttribute('data-site-theme');
    if (siteTheme === 'light') return 'light';
    if (siteTheme === 'dark') return 'dark';
  }

  if (host && typeof globalThis.getComputedStyle === 'function') {
    const style = globalThis.getComputedStyle(host);
    const isLight = isLightColor(style.getPropertyValue('--n-text-1').trim() || style.color);
    if (isLight !== undefined) return isLight ? 'dark' : 'light';
  }
  return 'dark';
}

/** The nearest element that sets a theme for its content. */
export function findChartThemeScope(host?: HTMLElement | null): Element | null {
  if (!host || typeof host.closest !== 'function') return null;
  return host.closest(
    '[data-n-theme="light"], [data-n-theme="dark"], .n-theme-light, .n-theme-dark',
  );
}
