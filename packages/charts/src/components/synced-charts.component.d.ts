import { InjectionToken } from '@angular/core';
/**
 * Internal token provided by `<n-synced-charts>` so descendant `<n-chart>`
 * components automatically share an ECharts sync group.
 */
export declare const NEURAL_CHART_SYNC_GROUP: InjectionToken<() => string>;
/**
 * Coordinates tooltips, crosshairs, and dataZoom across all descendant `<n-chart>`
 * instances using ECharts `connect(group)`.
 */
export declare class NSyncedCharts {
    /** Explicit sync group identifier. Defaults to an auto-generated unique group ID. */
    readonly group: import("@angular/core").InputSignal<string>;
}
//# sourceMappingURL=synced-charts.component.d.ts.map