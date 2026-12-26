import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  numberAttribute,
} from '@angular/core';

import { injectNChartsMessages } from '../i18n/charts-messages.provider.js';
import type { NChartThemeMode } from '../types.js';
import { NChartCard } from './chart-card.component.js';

export interface NActivityMatrixPeriod {
  label: string;
  /** Intensity levels 0..4 (flattened row-major grid). */
  levels: readonly number[];
  /** Text of each cell, such as `'3 June: 4 releases'`. By default, its level. */
  labels?: readonly string[];
  summary?: string;
}

/**
 * Contribution / telemetry activity matrix card with interactive period selector
 * pills, 5-level intensity squares, and a Less..More legend.
 */
@Component({
  selector: 'n-activity-matrix-card',
  standalone: true,
  imports: [NChartCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The input is also an attribute, which the browser would show as a tooltip.
  host: { '[attr.title]': 'null' },
  template: `
    <n-chart-card
      [eyebrow]="eyebrow()"
      [title]="title()"
      [subtitle]="activeSummary()"
      [delta]="delta()"
      [deltaTone]="deltaTone()"
      [headingLevel]="headingLevel()"
      [theme]="theme()"
    >
      <ng-content select="[nChartCardAction]" ngProjectAs="[nChartCardAction]" />
      @if (periods().length > 1) {
        <div class="n-act-matrix__periods" role="group" [attr.aria-label]="text.periods">
          @for (p of periods(); track idx; let idx = $index) {
            <button
              type="button"
              class="n-act-matrix__pill"
              [class.is-active]="activePeriod() === p"
              [attr.aria-pressed]="activePeriod() === p"
              (click)="selectedPeriod.set(idx)"
            >
              {{ p.label }}
            </button>
          }
        </div>
      }

      <div
        class="n-act-matrix__grid"
        [style.grid-template-columns]="'repeat(' + columns() + ', minmax(0, 1fr))'"
        role="img"
        [attr.aria-label]="description()"
      >
        @for (cell of cells(); track $index) {
          <span
            class="n-act-matrix__cell"
            [attr.data-level]="cell.level"
            [title]="cell.label"
          ></span>
        }
      </div>

      <div class="n-act-matrix__legend" aria-hidden="true">
        <span>{{ text.less }}</span>
        <span class="n-act-matrix__cell" data-level="0"></span>
        <span class="n-act-matrix__cell" data-level="1"></span>
        <span class="n-act-matrix__cell" data-level="2"></span>
        <span class="n-act-matrix__cell" data-level="3"></span>
        <span class="n-act-matrix__cell" data-level="4"></span>
        <span>{{ text.more }}</span>
      </div>

      <ng-content select="[nChartCardFooter]" ngProjectAs="[nChartCardFooter]" />
    </n-chart-card>
  `,
  styles: [
    `
      .n-act-matrix__periods {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 12px;
      }

      .n-act-matrix__pill {
        min-height: 26px;
        padding: 4px 10px;
        border-radius: 999px;
        border: 1px solid var(--n-border-1, rgba(255, 255, 255, 0.1));
        background: transparent;
        color: var(--n-text-2, rgba(255, 255, 255, 0.68));
        font-family: var(--n-font-mono, ui-monospace, monospace);
        font-size: 0.7rem;
        font-weight: 600;
        cursor: pointer;
        transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
      }

      .n-act-matrix__pill.is-active {
        background: color-mix(in srgb, var(--n-color-primary, #4285f4) 18%, transparent);
        border-color: var(--n-color-primary, #4285f4);
        color: var(--n-text-1, rgba(255, 255, 255, 0.92));
      }

      .n-act-matrix__pill:focus-visible {
        outline: 2px solid var(--n-color-primary, #4285f4);
        outline-offset: 2px;
      }

      .n-act-matrix__grid {
        display: grid;
        gap: 5px;
      }

      .n-act-matrix__cell {
        display: block;
        aspect-ratio: 1 / 1;
        border-radius: 4px;
        background: var(--n-progress-bg, rgba(130, 140, 165, 0.14));
      }

      .n-act-matrix__cell[data-level='1'] {
        background: color-mix(in srgb, var(--n-color-primary, #4285f4) 26%, transparent);
      }

      .n-act-matrix__cell[data-level='2'] {
        background: color-mix(in srgb, var(--n-color-primary, #4285f4) 50%, transparent);
      }

      .n-act-matrix__cell[data-level='3'] {
        background: color-mix(in srgb, var(--n-color-secondary, #7b5cf6) 76%, transparent);
      }

      .n-act-matrix__cell[data-level='4'] {
        background: var(--n-color-tertiary, #d946ef);
      }

      .n-act-matrix__legend {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 5px;
        margin-top: 10px;
        font-family: var(--n-font-mono, ui-monospace, monospace);
        font-size: 0.68rem;
        color: var(--n-text-2, rgba(255, 255, 255, 0.64));
      }

      .n-act-matrix__legend .n-act-matrix__cell {
        width: 10px;
        height: 10px;
      }
    `,
  ],
})
export class NActivityMatrixCard {
  protected readonly text = injectNChartsMessages();

  /** Small text above the title. */
  readonly eyebrow = input<string | undefined>(undefined);
  /** Title of the card. */
  readonly title = input<string | undefined>(undefined);
  /** Text below the title when the selected period has no `summary`. */
  readonly subtitle = input<string | undefined>(undefined);
  /** Change shown as a pill in the header, such as `'+12%'`. */
  readonly delta = input<string | undefined>(undefined);
  /** Color of the change pill. */
  readonly deltaTone = input<'neutral' | 'positive' | 'negative'>('neutral');
  /** Number of columns of the matrix. */
  readonly columns = input(10, { transform: numberAttribute });
  /** Level of the heading that has the title, from 1 to 6. */
  readonly headingLevel = input(3, { transform: numberAttribute });
  /** Theme of the card. `'auto'` follows the page. */
  readonly theme = input<NChartThemeMode>('auto');
  /** Periods that the user can choose, with their levels. */
  readonly periods = input.required<readonly NActivityMatrixPeriod[]>();
  /** Index of the selected period. */
  readonly selectedPeriod = model<number>(0);

  readonly activePeriod = computed(() => {
    const list = this.periods();
    return list[this.selectedPeriod()] ?? list[0];
  });

  readonly activeLevels = computed(() => this.activePeriod()?.levels ?? []);
  readonly activeSummary = computed(() => this.activePeriod()?.summary ?? this.subtitle());

  protected readonly cells = computed(() => {
    const labels = this.activePeriod()?.labels;
    return this.activeLevels().map((value, i) => {
      const level = Math.max(0, Math.min(4, Math.round(value) || 0));
      return { level, label: labels?.[i] ?? this.text.level(level) };
    });
  });

  protected readonly description = computed(() => {
    const cells = this.cells();
    const active = cells.filter(({ level }) => level > 0).length;
    const name = this.title() ?? this.text.activity;
    return `${name}. ${this.text.activeCells(active, cells.length)}`;
  });
}
