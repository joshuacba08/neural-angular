import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
  numberAttribute,
  viewChild,
} from '@angular/core';

import { NChart } from '../components/chart.component.js';
import { NEURAL_CHART_DARK_PALETTE } from '../theme-adapter.js';
import type {
  NChartOptionSource,
  NChartRenderer,
  NChartThemeMode,
  NChartValueFormat,
} from '../types.js';
import { createChartValueFormatter } from '../value-format.js';
import { NChartCard } from './chart-card.component.js';

export interface NRingQuotaSegment {
  label: string;
  value: number;
  /** By default, the next color of the theme. */
  color?: string;
  /** Text of the legend instead of `value`, such as `'12 GB'`. */
  formattedValue?: string;
}

/**
 * Storage / quota donut organism card with center percentage readout,
 * segmented breakdown legend, and optional footer CTA.
 */
@Component({
  selector: 'n-ring-quota-card',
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
      [delta]="delta()"
      [deltaTone]="deltaTone()"
      [headingLevel]="headingLevel()"
      [theme]="theme()"
    >
      <ng-content select="[nChartCardAction]" ngProjectAs="[nChartCardAction]" />
      <div class="n-ring-quota__layout">
        <div class="n-ring-quota__chart">
          <n-chart
            [options]="ringOption()"
            [renderer]="renderer()"
            [theme]="theme()"
            [height]="chartHeight()"
            [valueFormat]="valueFormat()"
            [ariaLabel]="title()"
          />
          <div class="n-ring-quota__center">
            <strong>{{ centerValue() }}</strong>
            @if (centerLabel()) {
              <span>{{ centerLabel() }}</span>
            }
          </div>
        </div>

        <ul class="n-ring-quota__legend">
          @for (seg of rows(); track $index) {
            <li (mouseenter)="highlight($index)" (mouseleave)="highlight(null)">
              <span class="n-ring-quota__dot" aria-hidden="true" [style.background]="seg.color"></span>
              <span class="n-ring-quota__lbl">{{ seg.label }}</span>
              <strong>{{ seg.display }}</strong>
            </li>
          }
        </ul>
      </div>
      <ng-content select="[nChartCardFooter]" ngProjectAs="[nChartCardFooter]" />
    </n-chart-card>
  `,
  styles: [
    `
      .n-ring-quota__layout {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(132px, 100%), 1fr));
        align-items: center;
        gap: 14px;
      }

      .n-ring-quota__chart {
        position: relative;
      }

      .n-ring-quota__center {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        pointer-events: none;
        text-align: center;
      }

      .n-ring-quota__center strong {
        font-family: var(--n-font-display, system-ui, sans-serif);
        font-size: 1.35rem;
        font-weight: 700;
        color: var(--n-text-1, rgba(255, 255, 255, 0.92));
        line-height: 1.1;
      }

      .n-ring-quota__center span {
        font-size: 0.7rem;
        color: var(--n-text-2, rgba(255, 255, 255, 0.64));
      }

      .n-ring-quota__legend {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 8px;
      }

      .n-ring-quota__legend li {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.78rem;
      }

      .n-ring-quota__dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        flex-shrink: 0;
      }

      .n-ring-quota__lbl {
        color: var(--n-text-2, rgba(255, 255, 255, 0.68));
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .n-ring-quota__legend strong {
        font-family: var(--n-font-mono, ui-monospace, monospace);
        font-size: 0.76rem;
        color: var(--n-text-1, rgba(255, 255, 255, 0.92));
      }
    `,
  ],
})
export class NRingQuotaCard {
  private readonly locale = inject(LOCALE_ID);

  /** Small text above the title. */
  readonly eyebrow = input<string | undefined>(undefined);
  /** Title of the card. */
  readonly title = input<string | undefined>(undefined);
  /** Secondary text below the title. */
  readonly subtitle = input<string | undefined>(undefined);
  /** Change shown as a pill in the header, such as `'+12%'`. */
  readonly delta = input<string | undefined>(undefined);
  /** Color of the change pill. */
  readonly deltaTone = input<'neutral' | 'positive' | 'negative'>('neutral');
  /** Main text in the center of the ring. */
  readonly centerValue = input.required<string>();
  /** Text below the center value. */
  readonly centerLabel = input<string | undefined>(undefined);
  /** Parts of the ring. */
  readonly segments = input.required<readonly NRingQuotaSegment[]>();
  /** How the values are written. By default, as numbers in the language of the application. */
  readonly valueFormat = input<NChartValueFormat | undefined>(undefined);
  /** Level of the heading that has the title, from 1 to 6. */
  readonly headingLevel = input(3, { transform: numberAttribute });
  /** CSS height of the chart. */
  readonly chartHeight = input<string>('136px');
  /** Rendering backend: `'svg'` or `'canvas'`. */
  readonly renderer = input<NChartRenderer>('svg');
  /** Theme of the card. `'auto'` follows the page. */
  readonly theme = input<NChartThemeMode>('auto');

  private readonly chart = viewChild(NChart);
  private readonly write = computed(() => createChartValueFormatter(this.locale, this.valueFormat()));

  protected readonly rows = computed(() => {
    const colors = this.chart()?.activePalette().series ?? NEURAL_CHART_DARK_PALETTE.series;
    return this.segments().map((segment, i) => ({
      label: segment.label,
      color: segment.color ?? colors[i % colors.length],
      display: segment.formattedValue ?? this.write()(segment.value),
    }));
  });

  readonly ringOption = computed<NChartOptionSource>(() => {
    const segments = this.segments();
    const write = this.write();
    const name = this.title();
    return (palette) => ({
      animationDuration: 420,
      tooltip: {
        trigger: 'item',
        confine: true,
        valueFormatter: (value: unknown) => write(Number(value)),
      },
      series: [
        {
          type: 'pie',
          name,
          radius: ['66%', '88%'],
          center: ['50%', '50%'],
          // One part alone is a whole ring.
          padAngle: segments.filter(({ value }) => value > 0).length > 1 ? 3 : 0,
          itemStyle: { borderRadius: 6 },
          label: { show: false },
          emphasis: { scaleSize: 4 },
          data: segments.map((segment, i) => ({
            name: segment.label,
            value: segment.value,
            itemStyle: { color: segment.color ?? palette.series[i % palette.series.length] },
          })),
        },
      ],
    });
  });

  protected highlight(index: number | null): void {
    this.chart()?.highlightPoint(index);
  }
}
