import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
  numberAttribute,
} from '@angular/core';

import { injectNChartsMessages } from '../i18n/charts-messages.provider.js';
import type { NChartThemeMode, NChartValueFormat } from '../types.js';
import { createChartValueFormatter } from '../value-format.js';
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
  // The input is also an attribute, which the browser would show as a tooltip.
  host: { '[attr.title]': 'null' },
  template: `
    <n-chart-card
      [eyebrow]="eyebrow()"
      [title]="title()"
      [subtitle]="subtitle()"
      [value]="value()"
      [delta]="delta()"
      [deltaTone]="deltaTone()"
      [headingLevel]="headingLevel()"
      [theme]="theme()"
    >
      <ng-content select="[nChartCardAction]" ngProjectAs="[nChartCardAction]" />
      <ol class="n-ranked-bars" role="list">
        @for (row of normalizedRows(); track $index) {
          <li class="n-ranked-bars__row">
            <div class="n-ranked-bars__meta">
              <span class="n-ranked-bars__label">{{ row.label }}</span>
              <strong class="n-ranked-bars__val">{{ row.display }}</strong>
            </div>
            <div class="n-ranked-bars__track" aria-hidden="true">
              <div
                class="n-ranked-bars__fill"
                [style.width.%]="row.pct"
                [style.background]="row.color"
              ></div>
            </div>
          </li>
        } @empty {
          <li class="n-ranked-bars__empty">{{ text.empty }}</li>
        }
      </ol>
      <ng-content select="[nChartCardFooter]" ngProjectAs="[nChartCardFooter]" />
    </n-chart-card>
  `,
  styles: [
    `
      .n-ranked-bars {
        display: grid;
        gap: 10px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .n-ranked-bars__row {
        display: grid;
        gap: 5px;
      }

      .n-ranked-bars__empty {
        padding: 12px 0;
        color: var(--n-text-2, rgba(255, 255, 255, 0.72));
        font-size: 0.8125rem;
        text-align: center;
      }

      .n-ranked-bars__meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.78rem;
      }

      .n-ranked-bars__label {
        min-width: 0;
        overflow-wrap: anywhere;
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

      @media (prefers-reduced-motion: reduce) {
        .n-ranked-bars__fill {
          transition: none;
        }
      }
    `,
  ],
})
export class NRankedBarCard {
  private readonly locale = inject(LOCALE_ID);
  protected readonly text = injectNChartsMessages();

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
  /** How the values are written. By default, as numbers in the language of the application. */
  readonly valueFormat = input<NChartValueFormat | undefined>(undefined);
  /** Level of the heading that has the title, from 1 to 6. */
  readonly headingLevel = input(3, { transform: numberAttribute });
  /** Theme of the card. `'auto'` follows the page. */
  readonly theme = input<NChartThemeMode>('auto');
  /** Colors for the rows that have no `color`. */
  readonly palette = input<readonly string[]>([
    'var(--n-color-tertiary, #d946ef)',
    'color-mix(in srgb, var(--n-color-tertiary, #d946ef), var(--n-color-secondary, #7b5cf6))',
    'var(--n-color-secondary, #7b5cf6)',
    'color-mix(in srgb, var(--n-color-secondary, #7b5cf6), var(--n-color-primary, #4285f4))',
    'var(--n-color-primary, #4285f4)',
    '#06b6d4',
  ]);

  readonly normalizedRows = computed(() => {
    const list = this.items();
    const max = Math.max(...list.map((i) => i.value), 0);
    const ramp = this.palette();
    const write = createChartValueFormatter(this.locale, this.valueFormat());
    return list.map((item, idx) => ({
      label: item.label,
      display: item.formattedValue ?? write(item.value),
      // A small value can still be seen, and zero has no bar.
      pct: item.value > 0 ? Math.max(2, (item.value / max) * 100) : 0,
      color: item.color ?? ramp[idx % ramp.length] ?? 'var(--n-color-primary, #4285f4)',
    }));
  });
}
