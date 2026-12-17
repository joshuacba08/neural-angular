import type { NChartAnnotationConfig, NChartBandConfig, NChartOption, NChartPalette, NChartReferenceLineConfig, NChartSeriesConfig } from './types.js';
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
export declare function mergeChartOptions(base: Record<string, unknown>, overrides?: Record<string, unknown> | null): NChartOption;
/**
 * Builds common Neural-themed chrome (typography, legend, tooltip, axis styles)
 * shared by compound and preset builders.
 */
export declare function buildBaseChartChrome(palette: NChartPalette, options?: {
    title?: string;
    subtitle?: string;
    showLegend?: boolean;
    animations?: boolean;
}): Record<string, unknown>;
/**
 * Compiles the declarative `<n-chart>` compound API (`<n-chart-series>`,
 * `<n-chart-band>`, `<n-chart-annotation>`, `<n-chart-reference-line>`) into
 * a complete, themed ECharts option.
 */
export declare function buildCompoundChartOption(input: NCompoundChartInput, palette: NChartPalette): NChartOption;
//# sourceMappingURL=option-builders.d.ts.map