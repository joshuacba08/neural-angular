import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { NChart } from '../components/chart.component.js';
import type { NChartOption, NChartRenderer, NChartThemeMode } from '../types.js';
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
  template: `
    <n-chart-card
      [eyebrow]="eyebrow()"
      [title]="title()"
      [subtitle]="subtitle()"
      [value]="value()"
      [valueLabel]="valueLabel()"
      [delta]="delta()"
      [deltaTone]="deltaTone()"
    >
      <n-chart
        [options]="sparkOption()"
        [renderer]="renderer()"
        [theme]="theme()"
        [height]="chartHeight()"
        [ariaLabel]="title() ?? value() ?? 'KPI trend chart'"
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
  /** Color of the trend line. */
  readonly color = input<string>('#7b5cf6');
  /** CSS height of the chart. */
  readonly chartHeight = input<string>('110px');
  /** Rendering backend: `'svg'` or `'canvas'`. */
  readonly renderer = input<NChartRenderer>('svg');
  /** Theme of the chart. `'auto'` follows the page. */
  readonly theme = input<NChartThemeMode>('auto');

  readonly sparkOption = computed<NChartOption>(() => {
    const pts = [...this.data()];
    const cats = this.labels() ?? pts.map((_, i) => `#${i + 1}`);
    const stroke = this.color();
    return {
      backgroundColor: 'transparent',
      animationDuration: 360,
      grid: { top: 8, left: 2, right: 2, bottom: 2 },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { lineStyle: { color: stroke, opacity: 0.45, type: 'dashed' } },
      },
      xAxis: { type: 'category', show: false, boundaryGap: false, data: [...cats] },
      yAxis: { type: 'value', show: false, scale: true },
      series: [
        {
          type: 'line',
          data: pts,
          smooth: 0.42,
          showSymbol: false,
          symbolSize: 6,
          itemStyle: { color: stroke },
          lineStyle: { width: 2.4, color: stroke },
          areaStyle: { color: stroke, opacity: 0.14 },
        },
      ],
    };
  });
}
