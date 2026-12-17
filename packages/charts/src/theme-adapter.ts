import type { NChartPalette, NChartResolvedTheme } from './types.js';

export const NEURAL_CHART_DARK_PALETTE: NChartPalette = {
  canvas: '#06060e',
  surface: '#0f0f1c',
  surfaceAlt: '#141426',
  text: 'rgba(255, 255, 255, 0.92)',
  textMuted: 'rgba(255, 255, 255, 0.64)',
  textSubtle: 'rgba(255, 255, 255, 0.44)',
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
  textSubtle: 'rgba(15, 18, 36, 0.52)',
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
 */
export function resolveNeuralChartPalette(
  theme: NChartResolvedTheme,
  host?: HTMLElement | null,
): NChartPalette {
  const base = theme === 'light' ? NEURAL_CHART_LIGHT_PALETTE : NEURAL_CHART_DARK_PALETTE;
  if (typeof globalThis.getComputedStyle !== 'function' || !host) {
    return base;
  }

  const style = globalThis.getComputedStyle(host);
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
    series: [secondary, primary, success, danger, tertiary, base.series[5], warning],
  };
}

/**
 * Detects whether the nearest ancestor theme scope or document root is in dark or light mode.
 */
export function detectHostChartTheme(
  doc: Document | null | undefined,
  host?: HTMLElement | null,
): NChartResolvedTheme {
  if (host && typeof host.closest === 'function') {
    const scoped = host.closest('[data-n-theme], .n-theme-light, .n-theme-dark');
    if (scoped) {
      const attr = scoped.getAttribute('data-n-theme');
      if (attr === 'light' || scoped.classList.contains('n-theme-light')) return 'light';
      if (attr === 'dark' || scoped.classList.contains('n-theme-dark')) return 'dark';
    }
  }

  const root = doc?.documentElement;
  if (root) {
    const nTheme = root.getAttribute('data-n-theme');
    if (nTheme === 'light' || root.classList.contains('n-theme-light')) return 'light';
    if (nTheme === 'dark' || root.classList.contains('n-theme-dark')) return 'dark';

    const siteTheme = root.getAttribute('data-site-theme');
    if (siteTheme === 'light') return 'light';
    if (siteTheme === 'dark') return 'dark';
  }

  return 'dark';
}
