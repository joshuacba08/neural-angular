import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  numberAttribute,
} from '@angular/core';

import type { NChartThemeMode } from '../types.js';

/**
 * Composable organism card shell for analytics widgets.
 * Provides consistent header (eyebrow, title, subtitle, delta pill, trailing action),
 * optional headline KPI readout, chart body slot, and footer slot (owner/legend/CTA).
 */
@Component({
  selector: 'n-chart-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The input is also an attribute, which the browser would show as a tooltip.
  host: { '[attr.title]': 'null' },
  template: `
    <article
      class="n-chart-card"
      [class.n-chart-card--accent]="accentHeader()"
      [attr.data-n-theme]="theme() === 'auto' ? null : theme()"
    >
      <header class="n-chart-card__header">
        <div class="n-chart-card__titles">
          @if (eyebrow()) {
            <span class="n-chart-card__eyebrow">{{ eyebrow() }}</span>
          }
          @if (title()) {
            <div class="n-chart-card__title" role="heading" [attr.aria-level]="headingLevel()">{{ title() }}</div>
          }
          @if (subtitle()) {
            <p class="n-chart-card__subtitle">{{ subtitle() }}</p>
          }
        </div>

        <div class="n-chart-card__header-end">
          @if (delta()) {
            <span
              class="n-chart-card__delta"
              [class.n-chart-card__delta--up]="deltaTone() === 'positive'"
              [class.n-chart-card__delta--down]="deltaTone() === 'negative'"
            >
              {{ delta() }}
            </span>
          }
          <ng-content select="[nChartCardAction]" />
        </div>
      </header>

      @if (value()) {
        <div class="n-chart-card__kpi">
          <strong class="n-chart-card__value">{{ value() }}</strong>
          @if (valueLabel()) {
            <span class="n-chart-card__value-label">{{ valueLabel() }}</span>
          }
        </div>
      }

      <div class="n-chart-card__body">
        <ng-content />
      </div>

      <footer class="n-chart-card__footer">
        <ng-content select="[nChartCardFooter]" />
      </footer>
    </article>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        min-width: 0;
      }

      .n-chart-card {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 18px 20px;
        border-radius: var(--n-radius-lg, 16px);
        border: 1px solid var(--n-border-1, rgba(255, 255, 255, 0.08));
        background: var(--n-surface-1, #0f0f1c);
        color: var(--n-text-1, rgba(255, 255, 255, 0.92));
        font-family: var(--n-font-body, system-ui, sans-serif);
        box-shadow: var(--n-elevation-1, 0 1px 4px rgba(0, 0, 0, 0.45));
        box-sizing: border-box;
      }

      .n-chart-card--accent {
        border-top: 3px solid var(--n-color-secondary, #7b5cf6);
      }

      .n-chart-card__header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
      }

      .n-chart-card__titles {
        display: grid;
        gap: 3px;
        min-width: 0;
      }

      .n-chart-card__eyebrow {
        font-family: var(--n-font-mono, ui-monospace, monospace);
        font-size: 0.68rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--n-text-2, rgba(255, 255, 255, 0.64));
      }

      .n-chart-card__title {
        margin: 0;
        overflow-wrap: anywhere;
        font-family: var(--n-font-display, system-ui, sans-serif);
        font-size: 0.96rem;
        font-weight: 600;
        color: var(--n-text-1, rgba(255, 255, 255, 0.92));
        line-height: 1.3;
      }

      .n-chart-card__subtitle {
        margin: 0;
        font-size: 0.78rem;
        color: var(--n-text-2, rgba(255, 255, 255, 0.64));
        line-height: 1.45;
      }

      .n-chart-card__header-end {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      .n-chart-card__delta {
        padding: 3px 9px;
        border-radius: 999px;
        font-family: var(--n-font-mono, ui-monospace, monospace);
        font-size: 0.72rem;
        font-weight: 600;
        background: var(--n-surface-3, rgba(255, 255, 255, 0.06));
        color: var(--n-text-2, rgba(255, 255, 255, 0.7));
      }

      .n-chart-card__delta--up {
        background: var(--n-color-success-alpha-10, rgba(52, 168, 83, 0.12));
        color: var(--n-color-success, #34a853);
      }

      .n-chart-card__delta--down {
        background: var(--n-color-danger-alpha-10, rgba(234, 67, 53, 0.12));
        /* A little nearer to the text color, so it can be read on its background. */
        color: color-mix(in srgb, var(--n-color-danger, #ea4335) 88%, var(--n-text-1, #ffffff));
      }

      .n-chart-card__kpi {
        display: flex;
        align-items: baseline;
        gap: 8px;
        flex-wrap: wrap;
      }

      .n-chart-card__value {
        font-family: var(--n-font-display, system-ui, sans-serif);
        font-size: 1.65rem;
        font-weight: 700;
        letter-spacing: -0.03em;
        line-height: 1.1;
        color: var(--n-text-1, rgba(255, 255, 255, 0.92));
      }

      .n-chart-card__value-label {
        font-size: 0.76rem;
        color: var(--n-text-2, rgba(255, 255, 255, 0.64));
      }

      .n-chart-card__body {
        width: 100%;
        min-width: 0;
      }

      .n-chart-card__footer:empty {
        display: none;
      }

      .n-chart-card__footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding-top: 10px;
        border-top: 1px solid var(--n-border-0, rgba(255, 255, 255, 0.05));
        font-size: 0.78rem;
        color: var(--n-text-2, rgba(255, 255, 255, 0.64));
      }
    `,
  ],
})
export class NChartCard {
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
  readonly deltaTone = input<'neutral' | 'positive' | 'negative'>('neutral');
  /** Draws an accent line along the top of the card. */
  readonly accentHeader = input(false, { transform: booleanAttribute });
  /** Theme of the card. `'auto'` follows the page. */
  readonly theme = input<NChartThemeMode>('auto');
  /** Level of the heading that has the title, from 1 to 6. */
  readonly headingLevel = input(3, { transform: numberAttribute });
}
