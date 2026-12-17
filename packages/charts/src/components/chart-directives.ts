import { booleanAttribute, Directive, input, numberAttribute } from '@angular/core';

import type {
  NChartAnnotationConfig,
  NChartBandConfig,
  NChartLineStyle,
  NChartReferenceLineConfig,
  NChartSeriesConfig,
  NChartSeriesType,
} from '../types.js';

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
  readonly name = input.required<string>();
  readonly type = input<NChartSeriesType>('line');
  readonly data = input.required<NChartSeriesConfig['data']>();
  readonly color = input<string | undefined>(undefined);
  readonly smooth = input(true, { transform: booleanAttribute });
  readonly area = input(false, { transform: booleanAttribute });
  readonly stack = input<string | undefined>(undefined);
  readonly lineStyle = input<NChartLineStyle>('solid');
  readonly yAxisIndex = input(0, { transform: numberAttribute });
  readonly barMaxWidth = input<number | undefined>(undefined);
  readonly showSymbol = input(false, { transform: booleanAttribute });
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
  readonly label = input.required<string>();
  readonly from = input.required<string | number>();
  readonly to = input.required<string | number>();
  readonly color = input<string | undefined>(undefined);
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
  readonly label = input.required<string>();
  readonly sublabel = input<string | undefined>(undefined);
  readonly coord = input.required<[string | number, number]>();
  readonly seriesName = input<string | undefined>(undefined);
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
  readonly label = input.required<string>();
  readonly value = input.required<number, string | number>({ transform: numberAttribute });
  readonly color = input<string | undefined>(undefined);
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
