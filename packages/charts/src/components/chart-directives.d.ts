import type { NChartAnnotationConfig, NChartBandConfig, NChartLineStyle, NChartReferenceLineConfig, NChartSeriesConfig, NChartSeriesType } from '../types.js';
/**
 * Declarative series child for `<n-chart>`.
 *
 * @example
 * ```html
 * <n-chart-series name="Expansion ARR" type="line" [data]="arr" color="#7b5cf6" [area]="true" />
 * ```
 */
export declare class NChartSeries {
    /** Name shown in the legend and the tooltip. */
    readonly name: import("@angular/core").InputSignal<string>;
    /** How the series is drawn. */
    readonly type: import("@angular/core").InputSignal<NChartSeriesType>;
    /** Values in the order of `categories`. Use `null` for a gap. */
    readonly data: import("@angular/core").InputSignal<readonly (number | [string | number, number] | Record<string, unknown> | null)[]>;
    /** Color of the series. By default it comes from the palette. */
    readonly color: import("@angular/core").InputSignal<string | undefined>;
    /** Draws lines as curves. */
    readonly smooth: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    /** Fills the area below the line. */
    readonly area: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    /** Series with the same stack name are added on top of each other. */
    readonly stack: import("@angular/core").InputSignal<string | undefined>;
    /** Stroke of the line. */
    readonly lineStyle: import("@angular/core").InputSignal<NChartLineStyle>;
    /** Index of the y axis that the series uses. */
    readonly yAxisIndex: import("@angular/core").InputSignalWithTransform<number, unknown>;
    /** Maximum width of each bar, in pixels. */
    readonly barMaxWidth: import("@angular/core").InputSignal<number | undefined>;
    /** Shows a mark on every data point of a line. */
    readonly showSymbol: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    /** How to reduce the points of a long line. */
    readonly sampling: import("@angular/core").InputSignal<"lttb" | "average" | "min" | "max" | "sum" | undefined>;
    toConfig(): NChartSeriesConfig;
}
/**
 * Shaded vertical phase window (`markArea`) inside `<n-chart>`.
 *
 * @example
 * ```html
 * <n-chart-band label="Public beta" from="May 2024" to="Aug 2024" color="#06b6d4" />
 * ```
 */
export declare class NChartBand {
    /** Text shown on the band. */
    readonly label: import("@angular/core").InputSignal<string>;
    /** Category or x value where the band starts. */
    readonly from: import("@angular/core").InputSignal<string | number>;
    /** Category or x value where the band ends. */
    readonly to: import("@angular/core").InputSignal<string | number>;
    /** Color of the band. */
    readonly color: import("@angular/core").InputSignal<string | undefined>;
    /** Opacity of the band, from 0 to 1. */
    readonly opacity: import("@angular/core").InputSignalWithTransform<number, unknown>;
    toConfig(): NChartBandConfig;
}
/**
 * Callout annotation marker (`markPoint`) pinned to a coordinate inside `<n-chart>`.
 */
export declare class NChartAnnotation {
    /** Main text of the callout. */
    readonly label: import("@angular/core").InputSignal<string>;
    /** Second line of the callout. */
    readonly sublabel: import("@angular/core").InputSignal<string | undefined>;
    /** Position as `[category or x value, y value]`. */
    readonly coord: import("@angular/core").InputSignal<[string | number, number]>;
    /** Name of the series that the callout belongs to. */
    readonly seriesName: import("@angular/core").InputSignal<string | undefined>;
    /** Color of the callout. */
    readonly color: import("@angular/core").InputSignal<string | undefined>;
    toConfig(): NChartAnnotationConfig;
}
/**
 * Horizontal baseline or threshold (`markLine`) inside `<n-chart>`.
 */
export declare class NChartReferenceLine {
    /** Text shown on the line. */
    readonly label: import("@angular/core").InputSignal<string>;
    /** Value of the y axis where the line is drawn. */
    readonly value: import("@angular/core").InputSignalWithTransform<number, string | number>;
    /** Color of the line. */
    readonly color: import("@angular/core").InputSignal<string | undefined>;
    /** Stroke of the line. */
    readonly lineStyle: import("@angular/core").InputSignal<NChartLineStyle>;
    toConfig(): NChartReferenceLineConfig;
}
//# sourceMappingURL=chart-directives.d.ts.map