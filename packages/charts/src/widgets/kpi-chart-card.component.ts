import { ChangeDetectionStrategy, Component, computed, input, numberAttribute } from '@angular/core';

import { NChart } from '../components/chart.component.js';
import type {
  NChartOptionSource,
  NChartRenderer,
  NChartThemeMode,
  NChartValueFormat,
} from '../types.js';
import { NChartCard } from './chart-card.component.js';

/**
 * KPI sparkline organism card: pairs a bold metric readout, trend delta badge,
 * optional owner/caption metadata, and a smooth area sparkline.
 */
@Component({
  selector: 'n-kpi-chart-card',
  standalone: true,
  imports: [NChartCard, NChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The input is also an attribute, which the browser would show as a tooltip.
  host: { '[attr.title]': 'null' },
  template: `
    <n-chart-card
      [eyebrow]="eyebrow()"
      [title]="title()"
      [subtitle]="subtitle()"
      [value]="value()"
      [valueLabel]="valueLabel()"
      [delta]="delta()"
      [deltaTone]="deltaTone()"
      [headingLevel]="headingLevel()"
      [theme]="theme()"
    >
      <ng-content select="[nChartCardAction]" ngProjectAs="[nChartCardAction]" />
      <n-chart
        [options]="sparkOption()"
        [renderer]="renderer()"
        [theme]="theme()"
        [height]="chartHeight()"
        [valueFormat]="valueFormat()"
        [empty]="data().length === 0"
        [ariaLabel]="title() ?? value()"
      />
      <ng-content select="[nChartCardFooter]" ngProjectAs="[nChartCardFooter]" />
    </n-chart-card>
  `,
})
export class NKpiChartCard {
  /** Small text above the title. */
  readonly eyebrow = input<string | undefined>(undefined);
  /** Title of the card. */
  readonly title = input<string | undefined>(undefined);
  /** Secondary text below the title. */
  readonly subtitle = input<string | undefined>(undefined);
  /** Main figure, already formatted. */
  readonly value = input.required<string>();
  /** Text next to the main figure. */
  readonly valueLabel = input<string | undefined>(undefined);
  /** Change shown as a pill in the header, such as `'+12%'`. */
  readonly delta = input<string | undefined>(undefined);
  /** Color of the change pill. */
  readonly deltaTone = input<'neutral' | 'positive' | 'negative'>('positive');
  /** Values of the trend line. */
  readonly data = input.required<readonly number[]>();
  /** Labels of the values in the tooltip. By default, their position. */
  readonly labels = input<readonly string[] | undefined>(undefined);
  /** Color of the trend line. By default, the first one of the theme. */
  readonly color = input<string | undefined>(undefined);
  /** How the values are written. By default, as numbers in the language of the application. */
  readonly valueFormat = input<NChartValueFormat | undefined>(undefined);
  /** Level of the heading that has the title, from 1 to 6. */
  readonly headingLevel = input(3, { transform: numberAttribute });
  /** CSS height of the chart. */
  readonly chartHeight = input<string>('110px');
  /** Rendering backend: `'svg'` or `'canvas'`. */
  readonly renderer = input<NChartRenderer>('svg');
  /** Theme of the card. `'auto'` follows the page. */
  readonly theme = input<NChartThemeMode>('auto');

  readonly sparkOption = computed<NChartOptionSource>(() => {
    const pts = [...this.data()];
    const labels = this.labels();
    const color = this.color();
    const name = this.title() ?? this.valueLabel();
    return (palette) => {
      const stroke = color ?? palette.series[0];
      return {
        animationDuration: 360,
        // The line keeps its whole width at the edges.
        grid: { top: 8, left: 3, right: 3, bottom: 3 },
        tooltip: {
          trigger: 'axis',
          confine: true,
          axisPointer: { lineStyle: { color: stroke, opacity: 0.45, type: 'dashed' } },
        },
        xAxis: {
          type: 'category',
          show: false,
          boundaryGap: false,
          data: pts.map((_, i) => labels?.[i] ?? `#${i + 1}`),
        },
        yAxis: { type: 'value', show: false, scale: true },
        series: [
          {
            type: 'line',
            name,
            data: pts,
            smooth: 0.3,
            smoothMonotone: 'x',
            showSymbol: pts.length === 1,
            symbolSize: 6,
            itemStyle: { color: stroke },
            lineStyle: { width: 2.4, color: stroke },
            areaStyle: { color: stroke, opacity: 0.14 },
          },
        ],
      };
    };
  });
}
