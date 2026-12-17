export interface NActivityMatrixPeriod {
    label: string;
    /** Intensity levels 0..4 (flattened row-major grid). */
    levels: readonly number[];
    summary?: string;
}
/**
 * Contribution / telemetry activity matrix card with interactive period selector
 * pills, 5-level intensity squares, and a Less..More legend.
 */
export declare class NActivityMatrixCard {
    /** Small text above the title. */
    readonly eyebrow: import("@angular/core").InputSignal<string | undefined>;
    /** Title of the card. */
    readonly title: import("@angular/core").InputSignal<string | undefined>;
    /** Text below the title when the selected period has no `summary`. */
    readonly subtitle: import("@angular/core").InputSignal<string | undefined>;
    /** Change shown as a pill in the header, such as `'+12%'`. */
    readonly delta: import("@angular/core").InputSignal<string | undefined>;
    /** Color of the change pill. */
    readonly deltaTone: import("@angular/core").InputSignal<"neutral" | "positive" | "negative">;
    /** Number of columns of the matrix. */
    readonly columns: import("@angular/core").InputSignal<number>;
    /** Periods that the user can choose, with their levels. */
    readonly periods: import("@angular/core").InputSignal<readonly NActivityMatrixPeriod[]>;
    /** Index of the selected period. */
    readonly selectedPeriod: import("@angular/core").ModelSignal<number>;
    readonly activePeriod: import("@angular/core").Signal<NActivityMatrixPeriod>;
    readonly activeLevels: import("@angular/core").Signal<readonly number[]>;
    readonly activeSummary: import("@angular/core").Signal<string | undefined>;
}
//# sourceMappingURL=activity-matrix-card.component.d.ts.map