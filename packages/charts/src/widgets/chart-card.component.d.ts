/**
 * Composable organism card shell for analytics widgets.
 * Provides consistent header (eyebrow, title, subtitle, delta pill, trailing action),
 * optional headline KPI readout, chart body slot, and footer slot (owner/legend/CTA).
 */
export declare class NChartCard {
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
    /** Draws an accent line along the top of the card. */
    readonly accentHeader: import("@angular/core").InputSignal<boolean>;
}
//# sourceMappingURL=chart-card.component.d.ts.map