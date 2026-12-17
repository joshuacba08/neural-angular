import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { NChart } from '../components/chart.component.js';
import type { NChartOption, NChartRenderer, NChartThemeMode } from '../types.js';
import { NChartCard } from './chart-card.component.js';

/**
 * Vertical rounded capsule bar widget with full-height background tracks,
 * active-column highlight, and optional dashed target/average line.
 */
@Component({
  selector: 'n-capsule-bar-card',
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
        [options]="barOption()"
        [renderer]="renderer()"
        [theme]="theme()"
        [height]="chartHeight()"
        [ariaLabel]="title() ?? 'Capsule bar chart'"
      />
      <ng-content select="[nChartCardFooter]" ngProjectAs="[nChartCardFooter]" />
    </n-chart-card>
  `,
})
export class NCapsuleBarCard {
  /** Small text above the title. */
  readonly eyebrow = input<string | undefined>(undefined);
  /** Title of the card. */
  readonly title = input<string | undefined>(undefined);
  /** Secondary text below the title. */
  readonly subtitle = input<string | undefined>(undefined);
  /** Main figure, already formatted. */
  readonly value = input<string | undefined>(undefined);
  /** Text next to the main figure. */
  readonly valueLabel = input<string | undefined>(undefined);
  /** Change shown as a pill in the header, such as `'+12%'`. */
  readonly delta = input<string | undefined>(undefined);
  /** Color of the change pill. */
  readonly deltaTone = input<'neutral' | 'positive' | 'negative'>('positive');
  /** Labels of the bars. */
  readonly categories = input.required<readonly string[]>();
  /** Values of the bars, in the order of `categories`. */
  readonly data = input.required<readonly number[]>();
  /** Optional index of a highlighted peak column. */
  readonly highlightIndex = input<number | undefined>(undefined);
  /** Color of the bars when none is highlighted. */
  readonly color = input<string>('#7b5cf6');
  /** Color of the highlighted bar and of the target line. */
  readonly highlightColor = input<string>('#4285f4');
  /** Value where a dashed target line is drawn. */
  readonly targetLine = input<number | undefined>(undefined);
  /** CSS height of the chart. */
  readonly chartHeight = input<string>('170px');
  /** Rendering backend: `'svg'` or `'canvas'`. */
  readonly renderer = input<NChartRenderer>('svg');
  /** Theme of the chart. `'auto'` follows the page. */
  readonly theme = input<NChartThemeMode>('auto');

  readonly barOption = computed<NChartOption>(() => {
    const vals = this.data();
    const hi = this.highlightIndex();
    const baseColor = this.color();
    const hiColor = this.highlightColor();
    const target = this.targetLine();

    return {
      backgroundColor: 'transparent',
      animationDuration: 400,
      grid: { top: 14, left: 6, right: 6, bottom: 22 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'none' }, confine: true },
      xAxis: {
        type: 'category',
        data: [...this.categories()],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 10.5, color: 'rgba(130, 140, 165, 0.85)' },
      },
      yAxis: { type: 'value', show: false },
      series: [
        {
          type: 'bar',
          barMaxWidth: 14,
          showBackground: true,
          backgroundStyle: {
            color: 'rgba(130, 140, 165, 0.14)',
            borderRadius: 999,
          },
          itemStyle: { borderRadius: 999 },
          data: vals.map((v, idx) => ({
            value: v,
            itemStyle: {
              color: hi !== undefined ? (idx === hi ? hiColor : 'rgba(130, 140, 165, 0.34)') : baseColor,
            },
          })),
          ...(target !== undefined
            ? {
                markLine: {
                  silent: true,
                  symbol: 'none',
                  lineStyle: { color: hiColor, type: 'dashed', width: 1.2 },
                  label: { show: false },
                  data: [{ yAxis: target }],
                },
              }
            : {}),
        },
      ],
    };
  });
}
