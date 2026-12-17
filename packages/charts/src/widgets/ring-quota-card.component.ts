import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { NChart } from '../components/chart.component.js';
import type { NChartOption, NChartRenderer, NChartThemeMode } from '../types.js';
import { NChartCard } from './chart-card.component.js';

export interface NRingQuotaSegment {
  label: string;
  value: number;
  color: string;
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
  template: `
    <n-chart-card
      [eyebrow]="eyebrow()"
      [title]="title()"
      [subtitle]="subtitle()"
      [delta]="delta()"
      [deltaTone]="deltaTone()"
    >
      <div class="n-ring-quota__layout">
        <div class="n-ring-quota__chart">
          <n-chart
            [options]="ringOption()"
            [renderer]="renderer()"
            [theme]="theme()"
            [height]="chartHeight()"
            [ariaLabel]="title() ?? 'Quota ring chart'"
          />
          <div class="n-ring-quota__center">
            <strong>{{ centerValue() }}</strong>
            @if (centerLabel()) {
              <span>{{ centerLabel() }}</span>
            }
          </div>
        </div>

        <ul class="n-ring-quota__legend">
          @for (seg of segments(); track seg.label) {
            <li>
              <span class="n-ring-quota__dot" [style.background]="seg.color"></span>
              <span class="n-ring-quota__lbl">{{ seg.label }}</span>
              <strong>{{ seg.value }}</strong>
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
        grid-template-columns: minmax(120px, 148px) 1fr;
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
        color: var(--n-text-3, rgba(255, 255, 255, 0.5));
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
  /** Parts of the ring, with their color. */
  readonly segments = input.required<readonly NRingQuotaSegment[]>();
  /** CSS height of the chart. */
  readonly chartHeight = input<string>('136px');
  /** Rendering backend: `'svg'` or `'canvas'`. */
  readonly renderer = input<NChartRenderer>('svg');
  /** Theme of the chart. `'auto'` follows the page. */
  readonly theme = input<NChartThemeMode>('auto');

  readonly ringOption = computed<NChartOption>(() => ({
    backgroundColor: 'transparent',
    animationDuration: 420,
    tooltip: { trigger: 'item', confine: true, formatter: '{b}: <b>{c}</b> ({d}%)' },
    series: [
      {
        type: 'pie',
        radius: ['66%', '88%'],
        center: ['50%', '50%'],
        padAngle: 3,
        itemStyle: { borderRadius: 6 },
        label: { show: false },
        data: this.segments().map((s) => ({
          name: s.label,
          value: s.value,
          itemStyle: { color: s.color },
        })),
      },
    ],
  }));
}
