import { Component, computed, input, numberAttribute } from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type {
  NMeterGroupLabelPosition,
  NMeterGroupOrientation,
  NMeterItem,
} from './meter-group.types.js';

const DEFAULT_COLORS = [
  'var(--n-color-primary-bright)',
  'var(--n-color-secondary)',
  'var(--n-color-success)',
  'var(--n-color-warning)',
  'var(--n-color-tertiary)',
];

/** Bar that splits a total into labeled parts. */
@Component({
  selector: 'n-meter-group',
  standalone: true,
  imports: [NIcon],
  template: `
    <div
      class="n-meter-group"
      [class.n-meter-group--vertical]="orientation() === 'vertical'"
      [class.n-meter-group--label-start]="labelPosition() === 'start'"
    >
      <div
        class="n-meter-group__track"
        role="meter"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-valuemin]="0"
        [attr.aria-valuemax]="max()"
        [attr.aria-valuenow]="clampedTotal()"
        [attr.aria-valuetext]="valueText()"
      >
        @for (item of segments(); track $index) {
          <span
            class="n-meter-group__bar"
            [class.n-meter-group__bar--empty]="item.percent === 0"
            [style.width.%]="orientation() === 'horizontal' ? item.percent : null"
            [style.height.%]="orientation() === 'vertical' ? item.percent : null"
            [style.background]="item.color"
            [attr.title]="item.label + ': ' + item.percent + '%'"
          ></span>
        }
      </div>

      <ol class="n-meter-group__labels">
        @for (item of segments(); track $index) {
          <li class="n-meter-group__label-item">
            @if (item.icon) {
              <n-icon [name]="item.icon" size="xs" [style.color]="item.color" />
            } @else {
              <span class="n-meter-group__dot" [style.background]="item.color"></span>
            }
            <span class="n-meter-group__name">{{ item.label }}</span>
            <span class="n-meter-group__pct">({{ item.percent }}%)</span>
          </li>
        }
      </ol>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-meter-group {
        display: flex;
        flex-direction: column;
        gap: var(--n-space-3);
      }

      .n-meter-group--label-start {
        flex-direction: column-reverse;
      }

      .n-meter-group--vertical {
        flex-direction: row;
        align-items: stretch;
        gap: var(--n-space-4);
        min-height: 150px;
      }

      .n-meter-group__track {
        display: flex;
        width: 100%;
        height: 10px;
        overflow: hidden;
        border-radius: var(--n-radius-full);
        background: var(--n-progress-bg, rgba(255, 255, 255, 0.08));
      }

      .n-meter-group--vertical .n-meter-group__track {
        flex-direction: column;
        width: 10px;
        height: auto;
        min-height: 140px;
      }

      .n-meter-group__bar {
        display: block;
        min-width: 3px;
        height: 100%;
        transition:
          width var(--n-transition-slow),
          height var(--n-transition-slow);
      }

      /* Neighbors of similar colors stay apart. */
      .n-meter-group__bar:not(:last-child) {
        box-sizing: border-box;
        border-inline-end: 1px solid var(--n-bg-canvas);
      }

      .n-meter-group--vertical .n-meter-group__bar {
        width: 100%;
        min-height: 3px;
        border-inline-end: 0;
      }

      .n-meter-group--vertical .n-meter-group__bar:not(:last-child) {
        border-bottom: 1px solid var(--n-bg-canvas);
      }

      .n-meter-group__bar--empty {
        display: none;
      }

      @media (prefers-reduced-motion: reduce) {
        .n-meter-group__bar {
          transition: none;
        }
      }

      .n-meter-group__labels {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-wrap: wrap;
        gap: 10px 18px;
      }

      .n-meter-group--vertical .n-meter-group__labels {
        flex-direction: column;
        justify-content: center;
      }

      .n-meter-group__label-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: var(--n-font-size-12);
        color: var(--n-text-2);
      }

      .n-meter-group__dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex: 0 0 auto;
      }

      .n-meter-group__name {
        color: var(--n-text-1);
        font-weight: var(--n-font-weight-medium);
      }

      .n-meter-group__pct {
        font-family: var(--n-font-mono);
        font-size: 11px;
        color: var(--n-text-3);
      }

      @media (forced-colors: active) {
        /* Each color is the data, and it matches the legend. */
        .n-meter-group__bar,
        .n-meter-group__dot {
          forced-color-adjust: none;
        }
      }
    `,
  ],
})
export class NMeterGroup {
  protected readonly t = injectNeuralMessages();
  /** Segments with label, numeric value, optional icon, and color. */
  readonly value = input<readonly NMeterItem[]>([]);
  /** Upper bound used to compute segment percentages. */
  readonly max = input(100, { transform: numberAttribute });
  /** Track and legend orientation. */
  readonly orientation = input<NMeterGroupOrientation>('horizontal');
  /** Accessible name for screen readers. */
  readonly ariaLabel = input(this.t.totalUsage);
  /** Places the legend above or below the meter track. */
  readonly labelPosition = input<NMeterGroupLabelPosition>('end');

  readonly totalValue = computed(() =>
    this.value().reduce((acc, item) => acc + Math.max(0, item.value), 0),
  );

  /** A meter cannot go beyond its maximum. */
  protected readonly clampedTotal = computed(() =>
    Math.min(this.totalValue(), this.max()),
  );

  protected readonly valueText = computed(() =>
    this.segments()
      .map((item) => `${item.label} ${item.percent}%`)
      .join(', '),
  );

  readonly segments = computed(() => {
    const cap = Math.max(1, this.max());
    return this.value().map((item, idx) => ({
      ...item,
      color: item.color ?? DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
      percent: Math.min(
        100,
        Math.round((Math.max(0, item.value) / cap) * 1000) / 10,
      ),
    }));
  });
}
