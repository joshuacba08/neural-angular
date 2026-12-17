export interface NRankedBarItem {
    label: string;
    value: number;
    formattedValue?: string;
    color?: string;
}
/**
 * Horizontal ranked bar leaderboard card with smooth rounded fills,
 * automatic color ramp, and full-width background tracks.
 */
export declare class NRankedBarCard {
    /** Small text above the title. */
    readonly eyebrow: import("@angular/core").InputSignal<string | undefined>;
    /** Title of the card. */
    readonly title: import("@angular/core").InputSignal<string | undefined>;
    /** Secondary text below the title. */
    readonly subtitle: import("@angular/core").InputSignal<string | undefined>;
    /** Main figure, already formatted. */
    readonly value: import("@angular/core").InputSignal<string | undefined>;
    /** Change shown as a pill in the header, such as `'+12%'`. */
    readonly delta: import("@angular/core").InputSignal<string | undefined>;
    /** Color of the change pill. */
    readonly deltaTone: import("@angular/core").InputSignal<"neutral" | "positive" | "negative">;
    /** Rows, in the order in which they are shown. */
    readonly items: import("@angular/core").InputSignal<readonly NRankedBarItem[]>;
    /** Colors for the rows that have no `color`. */
    readonly palette: import("@angular/core").InputSignal<readonly string[]>;
    readonly normalizedRows: import("@angular/core").Signal<{
        label: string;
        display: string;
        pct: number;
        color: string;
    }[]>;
}
//# sourceMappingURL=ranked-bar-card.component.d.ts.map