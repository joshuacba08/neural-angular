import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { NChartCard } from './chart-card.component.js';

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
@Component({
  selector: 'n-ranked-bar-card',
  standalone: true,
  imports: [NChartCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <n-chart-card
      [eyebrow]="eyebrow()"
      [title]="title()"
      [subtitle]="subtitle()"
      [value]="value()"
      [delta]="delta()"
      [deltaTone]="deltaTone()"
    >
      <div class="n-ranked-bars" role="list">
        @for (row of normalizedRows(); track row.label) {
          <div class="n-ranked-bars__row" role="listitem">
            <div class="n-ranked-bars__meta">
              <span class="n-ranked-bars__label">{{ row.label }}</span>
              <strong class="n-ranked-bars__val">{{ row.display }}</strong>
            </div>
            <div class="n-ranked-bars__track">
              <div
                class="n-ranked-bars__fill"
                [style.width.%]="row.pct"
                [style.background]="row.color"
              ></div>
            </div>
          </div>
        }
      </div>
      <ng-content select="[nChartCardFooter]" ngProjectAs="[nChartCardFooter]" />
    </n-chart-card>
  `,
  styles: [
    `
      .n-ranked-bars {
        display: grid;
        gap: 10px;
      }

      .n-ranked-bars__row {
        display: grid;
        gap: 5px;
      }

      .n-ranked-bars__meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.78rem;
      }

      .n-ranked-bars__label {
        color: var(--n-text-2, rgba(255, 255, 255, 0.72));
      }

      .n-ranked-bars__val {
        font-family: var(--n-font-mono, ui-monospace, monospace);
        font-size: 0.74rem;
        color: var(--n-text-1, rgba(255, 255, 255, 0.92));
      }

      .n-ranked-bars__track {
        height: 10px;
        width: 100%;
        border-radius: 999px;
        background: var(--n-progress-bg, rgba(130, 140, 165, 0.14));
        overflow: hidden;
      }

      .n-ranked-bars__fill {
        height: 100%;
        border-radius: 999px;
        transition: width 320ms cubic-bezier(0.2, 0, 0, 1);
      }
    `,
  ],
})
export class NRankedBarCard {
  /** Small text above the title. */
  readonly eyebrow = input<string | undefined>(undefined);
  /** Title of the card. */
  readonly title = input<string | undefined>(undefined);
  /** Secondary text below the title. */
  readonly subtitle = input<string | undefined>(undefined);
  /** Main figure, already formatted. */
  readonly value = input<string | undefined>(undefined);
  /** Change shown as a pill in the header, such as `'+12%'`. */
  readonly delta = input<string | undefined>(undefined);
  /** Color of the change pill. */
  readonly deltaTone = input<'neutral' | 'positive' | 'negative'>('neutral');
  /** Rows, in the order in which they are shown. */
  readonly items = input.required<readonly NRankedBarItem[]>();
  /** Colors for the rows that have no `color`. */
  readonly palette = input<readonly string[]>([
    '#ec4899',
    '#d946ef',
    '#a855f7',
    '#7b5cf6',
    '#4f8eff',
    '#06b6d4',
  ]);

  readonly normalizedRows = computed(() => {
    const list = this.items();
    const max = Math.max(1, ...list.map((i) => i.value));
    const ramp = this.palette();
    return list.map((item, idx) => ({
      label: item.label,
      display: item.formattedValue ?? String(item.value),
      pct: Math.max(6, Math.round((item.value / max) * 100)),
      color: item.color ?? ramp[idx % ramp.length],
    }));
  });
}
