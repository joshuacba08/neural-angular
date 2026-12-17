import type { NChartPalette, NChartPalettePreset, NChartResolvedTheme } from './types.js';
export declare const NEURAL_CHART_PRESET_SERIES: Record<NChartPalettePreset, Record<NChartResolvedTheme, readonly string[]>>;
export declare const NEURAL_CHART_DARK_PALETTE: NChartPalette;
export declare const NEURAL_CHART_LIGHT_PALETTE: NChartPalette;
/**
 * Resolves the active Neural Angular chart palette from live `--n-*` CSS custom
 * properties when running in the browser, with calibrated SSR/standalone fallbacks.
 * Supports built-in `'neural'`, `'ocean'` (enterprise monochrome blue), and `'emerald'` presets.
 */
export declare function resolveNeuralChartPalette(theme: NChartResolvedTheme, host?: HTMLElement | null, preset?: NChartPalettePreset): NChartPalette;
/**
 * Detects whether the nearest ancestor theme scope or document root is in dark or light mode.
 */
export declare function detectHostChartTheme(doc: Document | null | undefined, host?: HTMLElement | null): NChartResolvedTheme;
//# sourceMappingURL=theme-adapter.d.ts.map