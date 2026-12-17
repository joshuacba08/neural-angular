import type { NChartRenderer, NChartThemeMode } from '../types.js';
/**
 * KPI sparkline organism card: pairs a bold metric readout, trend delta badge,
 * optional owner/caption metadata, and a smooth area sparkline.
 */
export declare class NKpiChartCard {
    /** Small text above the title. */
    readonly eyebrow: import("@angular/core").InputSignal<string | undefined>;
    /** Title of the card. */
    readonly title: import("@angular/core").InputSignal<string | undefined>;
    /** Secondary text below the title. */
    readonly subtitle: import("@angular/core").InputSignal<string | undefined>;
    /** Main figure, already formatted. */
    readonly value: import("@angular/core").InputSignal<string>;
    /** Text next to the main figure. */
    readonly valueLabel: import("@angular/core").InputSignal<string | undefined>;
    /** Change shown as a pill in the header, such as `'+12%'`. */
    readonly delta: import("@angular/core").InputSignal<string | undefined>;
    /** Color of the change pill. */
    readonly deltaTone: import("@angular/core").InputSignal<"neutral" | "positive" | "negative">;
    /** Values of the trend line. */
    readonly data: import("@angular/core").InputSignal<readonly number[]>;
    /** Labels of the values in the tooltip. By default, their position. */
    readonly labels: import("@angular/core").InputSignal<readonly string[] | undefined>;
    /** Color of the trend line. */
    readonly color: import("@angular/core").InputSignal<string>;
    /** CSS height of the chart. */
    readonly chartHeight: import("@angular/core").InputSignal<string>;
    /** Rendering backend: `'svg'` or `'canvas'`. */
    readonly renderer: import("@angular/core").InputSignal<NChartRenderer>;
    /** Theme of the chart. `'auto'` follows the page. */
    readonly theme: import("@angular/core").InputSignal<NChartThemeMode>;
    readonly sparkOption: import("@angular/core").Signal<import("echarts/core").EChartsCoreOption>;
}
//# sourceMappingURL=kpi-chart-card.component.d.ts.map