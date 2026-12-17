import type { NChartRenderer, NChartThemeMode } from '../types.js';
export interface NRingQuotaSegment {
    label: string;
    value: number;
    color: string;
}
/**
 * Storage / quota donut organism card with center percentage readout,
 * segmented breakdown legend, and optional footer CTA.
 */
export declare class NRingQuotaCard {
    /** Small text above the title. */
    readonly eyebrow: import("@angular/core").InputSignal<string | undefined>;
    /** Title of the card. */
    readonly title: import("@angular/core").InputSignal<string | undefined>;
    /** Secondary text below the title. */
    readonly subtitle: import("@angular/core").InputSignal<string | undefined>;
    /** Change shown as a pill in the header, such as `'+12%'`. */
    readonly delta: import("@angular/core").InputSignal<string | undefined>;
    /** Color of the change pill. */
    readonly deltaTone: import("@angular/core").InputSignal<"neutral" | "positive" | "negative">;
    /** Main text in the center of the ring. */
    readonly centerValue: import("@angular/core").InputSignal<string>;
    /** Text below the center value. */
    readonly centerLabel: import("@angular/core").InputSignal<string | undefined>;
    /** Parts of the ring, with their color. */
    readonly segments: import("@angular/core").InputSignal<readonly NRingQuotaSegment[]>;
    /** CSS height of the chart. */
    readonly chartHeight: import("@angular/core").InputSignal<string>;
    /** Rendering backend: `'svg'` or `'canvas'`. */
    readonly renderer: import("@angular/core").InputSignal<NChartRenderer>;
    /** Theme of the chart. `'auto'` follows the page. */
    readonly theme: import("@angular/core").InputSignal<NChartThemeMode>;
    readonly ringOption: import("@angular/core").Signal<import("echarts/core").EChartsCoreOption>;
}
//# sourceMappingURL=ring-quota-card.component.d.ts.map