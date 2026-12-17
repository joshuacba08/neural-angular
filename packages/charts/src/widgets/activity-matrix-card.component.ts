import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';

import { NChartCard } from './chart-card.component.js';

export interface NActivityMatrixPeriod {
  label: string;
  /** Intensity levels 0..4 (flattened row-major grid). */
  levels: readonly number[];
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
  template: `
    <n-chart-card
      [eyebrow]="eyebrow()"
      [title]="title()"
      [subtitle]="activeSummary()"
      [delta]="delta()"
      [deltaTone]="deltaTone()"
    >
      @if (periods().length > 1) {
        <div class="n-act-matrix__periods" role="tablist" aria-label="Period selector">
          @for (p of periods(); track p.label; let idx = $index) {
            <button
              type="button"
              role="tab"
              class="n-act-matrix__pill"
              [class.is-active]="selectedPeriod() === idx"
              [attr.aria-selected]="selectedPeriod() === idx"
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
        [attr.aria-label]="title() ?? 'Activity matrix'"
      >
        @for (lvl of activeLevels(); track $index) {
          <span
            class="n-act-matrix__cell"
            [attr.data-level]="lvl"
            [title]="'Level ' + lvl + ' / 4'"
          ></span>
        }
      </div>

      <div class="n-act-matrix__legend" aria-hidden="true">
        <span>Less</span>
        <span class="n-act-matrix__cell" data-level="0"></span>
        <span class="n-act-matrix__cell" data-level="1"></span>
        <span class="n-act-matrix__cell" data-level="2"></span>
        <span class="n-act-matrix__cell" data-level="3"></span>
        <span class="n-act-matrix__cell" data-level="4"></span>
        <span>More</span>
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
        background: var(--n-color-primary, #4285f4);
        border-color: var(--n-color-primary, #4285f4);
        color: #ffffff;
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
        color: var(--n-text-3, rgba(255, 255, 255, 0.5));
      }

      .n-act-matrix__legend .n-act-matrix__cell {
        width: 10px;
        height: 10px;
      }
    `,
  ],
})
export class NActivityMatrixCard {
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
  readonly columns = input<number>(10);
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
}
