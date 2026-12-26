import { booleanAttribute, Directive, input, numberAttribute } from '@angular/core';

import type {
  NChartAnnotationConfig,
  NChartBandConfig,
  NChartLineStyle,
  NChartReferenceLineConfig,
  NChartSeriesConfig,
  NChartSeriesType,
} from '../types.js';

const optionalNumber = (value: unknown): number | undefined =>
  value === undefined || value === null ? undefined : numberAttribute(value);

/**
 * Declarative series child for `<n-chart>`.
 *
 * @example
 * ```html
 * <n-chart-series name="Expansion ARR" type="line" [data]="arr" color="#7b5cf6" [area]="true" />
 * ```
 */
@Directive({
  selector: 'n-chart-series',
  standalone: true,
})
export class NChartSeries {
  /** Name shown in the legend and the tooltip. */
  readonly name = input.required<string>();
  /** How the series is drawn. */
  readonly type = input<NChartSeriesType>('line');
  /**
   * Values in the order of `categories`, or pairs of `[x, y]`. The x can be a date, such as
   * `'2026-05-01'`. Use `null` for a gap.
   */
  readonly data = input.required<NChartSeriesConfig['data']>();
  /** Color of the series. By default it comes from the palette. */
  readonly color = input<string | undefined>(undefined);
  /** Draws lines as curves. */
  readonly smooth = input(true, { transform: booleanAttribute });
  /** Fills the area below the line. */
  readonly area = input(false, { transform: booleanAttribute });
  /** Series with the same stack name are added on top of each other. */
  readonly stack = input<string | undefined>(undefined);
  /** Stroke of the line. */
  readonly lineStyle = input<NChartLineStyle>('solid');
  /** Y axis that the series uses: 0, or 1 for a second axis with its own scale. */
  readonly yAxisIndex = input(0, { transform: numberAttribute });
  /** Maximum width of each bar, in pixels. By default, 64. */
  readonly barMaxWidth = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** Shows a mark on every data point of a line. */
  readonly showSymbol = input(false, { transform: booleanAttribute });
  /** Writes the value next to each point or bar. */
  readonly showValues = input(false, { transform: booleanAttribute });
  /** How to reduce the points of a long line. */
  readonly sampling = input<NChartSeriesConfig['sampling']>(undefined);

  toConfig(): NChartSeriesConfig {
    return {
      name: this.name(),
      type: this.type(),
      data: this.data(),
      color: this.color(),
      smooth: this.smooth(),
      area: this.area(),
      stack: this.stack(),
      lineStyle: this.lineStyle(),
      yAxisIndex: this.yAxisIndex(),
      barMaxWidth: this.barMaxWidth(),
      showSymbol: this.showSymbol(),
      showValues: this.showValues(),
      sampling: this.sampling(),
    };
  }
}

/**
 * Shaded vertical phase window (`markArea`) inside `<n-chart>`.
 *
 * @example
 * ```html
 * <n-chart-band label="Public beta" from="May 2024" to="Aug 2024" color="#06b6d4" />
 * ```
 */
@Directive({
  selector: 'n-chart-band',
  standalone: true,
})
export class NChartBand {
  /** Text shown on the band. */
  readonly label = input.required<string>();
  /** Category or x value where the band starts. */
  readonly from = input.required<string | number>();
  /** Category or x value where the band ends. */
  readonly to = input.required<string | number>();
  /** Color of the band. */
  readonly color = input<string | undefined>(undefined);
  /** Opacity of the band, from 0 to 1. */
  readonly opacity = input(0.09, { transform: numberAttribute });

  toConfig(): NChartBandConfig {
    return {
      label: this.label(),
      from: this.from(),
      to: this.to(),
      color: this.color(),
      opacity: this.opacity(),
    };
  }
}

/**
 * Callout annotation marker (`markPoint`) pinned to a coordinate inside `<n-chart>`.
 */
@Directive({
  selector: 'n-chart-annotation',
  standalone: true,
})
export class NChartAnnotation {
  /** Main text of the callout. */
  readonly label = input.required<string>();
  /** Second line of the callout. */
  readonly sublabel = input<string | undefined>(undefined);
  /** Position as `[category or x value, y value]`. */
  readonly coord = input.required<readonly [string | number, number]>();
  /** Name of the series that the callout belongs to. */
  readonly seriesName = input<string | undefined>(undefined);
  /** Color of the callout. */
  readonly color = input<string | undefined>(undefined);

  toConfig(): NChartAnnotationConfig {
    return {
      label: this.label(),
      sublabel: this.sublabel(),
      coord: this.coord(),
      seriesName: this.seriesName(),
      color: this.color(),
    };
  }
}

/**
 * Horizontal baseline or threshold (`markLine`) inside `<n-chart>`.
 */
@Directive({
  selector: 'n-chart-reference-line',
  standalone: true,
})
export class NChartReferenceLine {
  /** Text shown on the line. */
  readonly label = input.required<string>();
  /** Value of the y axis where the line is drawn. */
  readonly value = input.required<number, string | number>({ transform: numberAttribute });
  /** Color of the line. */
  readonly color = input<string | undefined>(undefined);
  /** Stroke of the line. */
  readonly lineStyle = input<NChartLineStyle>('dotted');

  toConfig(): NChartReferenceLineConfig {
    return {
      label: this.label(),
      value: this.value(),
      color: this.color(),
      lineStyle: this.lineStyle(),
    };
  }
}
