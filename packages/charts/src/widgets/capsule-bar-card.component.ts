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
 * Vertical rounded capsule bar widget with full-height background tracks,
 * active-column highlight, and optional dashed target/average line.
 */
@Component({
  selector: 'n-capsule-bar-card',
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
        [options]="barOption()"
        [renderer]="renderer()"
        [theme]="theme()"
        [height]="chartHeight()"
        [valueFormat]="valueFormat()"
        [empty]="data().length === 0"
        [ariaLabel]="title()"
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
  /** Color of the bars when none is highlighted. By default, the first one of the theme. */
  readonly color = input<string | undefined>(undefined);
  /** Color of the highlighted bar and of the target line. By default, the second one of the theme. */
  readonly highlightColor = input<string | undefined>(undefined);
  /** How the values are written. By default, as numbers in the language of the application. */
  readonly valueFormat = input<NChartValueFormat | undefined>(undefined);
  /** Level of the heading that has the title, from 1 to 6. */
  readonly headingLevel = input(3, { transform: numberAttribute });
  /** Value where a dashed target line is drawn. */
  readonly targetLine = input<number | undefined>(undefined);
  /** CSS height of the chart. */
  readonly chartHeight = input<string>('170px');
  /** Rendering backend: `'svg'` or `'canvas'`. */
  readonly renderer = input<NChartRenderer>('svg');
  /** Theme of the card. `'auto'` follows the page. */
  readonly theme = input<NChartThemeMode>('auto');

  readonly barOption = computed<NChartOptionSource>(() => {
    const vals = this.data();
    const hi = this.highlightIndex();
    const target = this.targetLine();
    const color = this.color();
    const highlightColor = this.highlightColor();
    const name = this.title();
    const categories = [...this.categories()];

    return (palette) => {
      const baseColor = color ?? palette.series[0];
      const hiColor = highlightColor ?? palette.series[1];
      return {
        animationDuration: 400,
        grid: { top: 14, left: 6, right: 6, bottom: 22 },
        tooltip: { trigger: 'axis', axisPointer: { type: 'none' }, confine: true },
        xAxis: {
          type: 'category',
          data: categories,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { fontSize: 10.5, hideOverlap: true },
        },
        // The axis reaches the target line, which would be outside if no bar gets there.
        yAxis: {
          type: 'value',
          show: false,
          max: target === undefined ? undefined : ({ max }: { max: number }) => Math.max(max, target * 1.04),
        },
        series: [
          {
            type: 'bar',
            name,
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
                color:
                  hi !== undefined
                    ? idx === hi
                      ? hiColor
                      : 'rgba(130, 140, 165, 0.5)'
                    : baseColor,
              },
            })),
            ...(target !== undefined
              ? {
                  markLine: {
                    silent: true,
                    animation: false,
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
    };
  });
}
