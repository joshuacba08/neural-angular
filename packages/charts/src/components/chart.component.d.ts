import type * as EChartsCore from 'echarts/core';
import type { EChartsType } from 'echarts/core';
import type { NChartPalettePreset, NChartPointEvent, NChartReadyEvent, NChartRenderer, NChartResolvedTheme, NChartThemeMode } from '../types.js';
/**
 * Unified Neural Angular chart surface powered by Apache ECharts 6.
 *
 * Supports dual SVG and Canvas rendering from the same Angular Signals API,
 * automatic `--n-*` Dark/Light theme resolution, SSR-safe browser hydration,
 * compound declarative children (`<n-chart-series>`, `<n-chart-band>`,
 * `<n-chart-annotation>`, `<n-chart-reference-line>`), and synced chart groups.
 */
export declare class NChart {
    private readonly globalConfig;
    private readonly doc;
    private readonly platformId;
    private readonly hostRef;
    private readonly destroyRef;
    private readonly errorHandler;
    private readonly parentSynced;
    private readonly fallbackSyncGroup;
    /** Rendering backend (`'svg'` or `'canvas'`). Switchable at runtime. */
    readonly renderer: import("@angular/core").InputSignal<NChartRenderer>;
    /** Theme mode: `'auto'` tracks `data-n-theme` / `data-site-theme`. */
    readonly theme: import("@angular/core").InputSignal<NChartThemeMode>;
    /** Built-in series palette preset (`'neural'`, `'ocean'`, or `'emerald'`). */
    readonly palette: import("@angular/core").InputSignal<NChartPalettePreset>;
    /** CSS height of the chart viewport. */
    readonly height: import("@angular/core").InputSignal<string>;
    /** Raw ECharts option object (used when not composing `<n-chart-series>` children). */
    readonly options: import("@angular/core").InputSignal<EChartsCore.EChartsCoreOption | null>;
    /** Deep-merged overrides applied on top of either compound or raw `options`. */
    readonly optionOverrides: import("@angular/core").InputSignal<Record<string, unknown> | null>;
    /** Title of the chart. */
    readonly title: import("@angular/core").InputSignal<string | undefined>;
    /** Text below the title. */
    readonly subtitle: import("@angular/core").InputSignal<string | undefined>;
    /** Labels of the x axis, one per data point. */
    readonly categories: import("@angular/core").InputSignal<readonly string[] | undefined>;
    /** Name of the y axis. */
    readonly yAxisName: import("@angular/core").InputSignal<string | undefined>;
    /** Lowest value of the y axis. By default it depends on the data. */
    readonly yAxisMin: import("@angular/core").InputSignal<number | undefined>;
    /** Highest value of the y axis. By default it depends on the data. */
    readonly yAxisMax: import("@angular/core").InputSignal<number | undefined>;
    /** Shows the legend. By default it depends on the number of series. */
    readonly showLegend: import("@angular/core").InputSignal<boolean | undefined>;
    /** Lets the user zoom in on a range of the x axis. */
    readonly showDataZoom: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    /** Animates changes, unless the user prefers reduced motion. */
    readonly animations: import("@angular/core").InputSignal<boolean>;
    /** Optional sync group id (inherits from ancestor `<n-synced-charts>` when omitted). */
    readonly syncGroup: import("@angular/core").InputSignal<string | undefined>;
    /** Displays a subtle loading overlay. */
    readonly loading: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    /** Displays an empty state overlay. */
    readonly empty: import("@angular/core").InputSignalWithTransform<boolean, unknown>;
    /** Message displayed when `empty` is true. */
    readonly emptyText: import("@angular/core").InputSignal<string>;
    /** Accessible label for screen readers. */
    readonly ariaLabel: import("@angular/core").InputSignal<string | undefined>;
    /** Emits whenever the underlying ECharts instance initializes or switches renderer. */
    readonly chartReady: import("@angular/core").OutputEmitterRef<NChartReadyEvent>;
    /** Emits when the user clicks a plotted data point or bar. */
    readonly pointClick: import("@angular/core").OutputEmitterRef<NChartPointEvent>;
    /** Emits the effective resolved theme (`'dark' | 'light'`). */
    readonly themeResolved: import("@angular/core").OutputEmitterRef<NChartResolvedTheme>;
    private readonly canvasHost;
    private readonly seriesChildren;
    private readonly bandChildren;
    private readonly annotationChildren;
    private readonly referenceLineChildren;
    private readonly echartsLib;
    private readonly chartInstance;
    private readonly detectedTheme;
    private readonly themeTick;
    readonly resolvedTheme: import("@angular/core").Signal<NChartResolvedTheme>;
    readonly effectiveSyncGroup: import("@angular/core").Signal<string | undefined>;
    readonly computedAriaLabel: import("@angular/core").Signal<string>;
    readonly resolvedOption: import("@angular/core").Signal<EChartsCore.EChartsCoreOption>;
    constructor();
    /** Forces an immediate layout recalculation. */
    resize(): void;
    /** Returns the active ECharts instance (browser only). */
    getInstance(): EChartsType | null;
    /** Exports the currently rendered chart as a data URL (PNG for Canvas, SVG for SVG). */
    exportDataUrl(type?: 'png' | 'svg'): string | null;
    private syncDetectedTheme;
}
//# sourceMappingURL=chart.component.d.ts.map