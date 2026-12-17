import type { NChartRenderer, NChartThemeMode } from '../types.js';
/**
 * Vertical rounded capsule bar widget with full-height background tracks,
 * active-column highlight, and optional dashed target/average line.
 */
export declare class NCapsuleBarCard {
    /** Small text above the title. */
    readonly eyebrow: import("@angular/core").InputSignal<string | undefined>;
    /** Title of the card. */
    readonly title: import("@angular/core").InputSignal<string | undefined>;
    /** Secondary text below the title. */
    readonly subtitle: import("@angular/core").InputSignal<string | undefined>;
    /** Main figure, already formatted. */
    readonly value: import("@angular/core").InputSignal<string | undefined>;
    /** Text next to the main figure. */
    readonly valueLabel: import("@angular/core").InputSignal<string | undefined>;
    /** Change shown as a pill in the header, such as `'+12%'`. */
    readonly delta: import("@angular/core").InputSignal<string | undefined>;
    /** Color of the change pill. */
    readonly deltaTone: import("@angular/core").InputSignal<"neutral" | "positive" | "negative">;
    /** Labels of the bars. */
    readonly categories: import("@angular/core").InputSignal<readonly string[]>;
    /** Values of the bars, in the order of `categories`. */
    readonly data: import("@angular/core").InputSignal<readonly number[]>;
    /** Optional index of a highlighted peak column. */
    readonly highlightIndex: import("@angular/core").InputSignal<number | undefined>;
    /** Color of the bars when none is highlighted. */
    readonly color: import("@angular/core").InputSignal<string>;
    /** Color of the highlighted bar and of the target line. */
    readonly highlightColor: import("@angular/core").InputSignal<string>;
    /** Value where a dashed target line is drawn. */
    readonly targetLine: import("@angular/core").InputSignal<number | undefined>;
    /** CSS height of the chart. */
    readonly chartHeight: import("@angular/core").InputSignal<string>;
    /** Rendering backend: `'svg'` or `'canvas'`. */
    readonly renderer: import("@angular/core").InputSignal<NChartRenderer>;
    /** Theme of the chart. `'auto'` follows the page. */
    readonly theme: import("@angular/core").InputSignal<NChartThemeMode>;
    readonly barOption: import("@angular/core").Signal<import("echarts/core").EChartsCoreOption>;
}
//# sourceMappingURL=capsule-bar-card.component.d.ts.map