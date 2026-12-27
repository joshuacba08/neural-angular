import {
  booleanAttribute,
  Component,
  computed,
  input,
} from '@angular/core';

let barChartId = 0;

/** Compact bar chart for use inside a card. */
@Component({
  selector: 'n-bar-chart',
  standalone: true,
  template: `
    <div class="n-bar-chart">
      <svg
        width="100%"
        [attr.height]="height()"
        viewBox="0 0 320 64"
        preserveAspectRatio="none"
        style="display: block; overflow: visible;"
        [attr.role]="ariaLabel() ? 'img' : null"
        [attr.aria-label]="ariaLabel() || null"
        [attr.aria-hidden]="ariaLabel() ? null : 'true'"
      >
        <defs>
          <linearGradient [attr.id]="gradientId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--n-color-primary)" stop-opacity="0.9" />
            <stop offset="100%" stop-color="var(--n-color-primary)" stop-opacity="0.2" />
          </linearGradient>
        </defs>

        @if (gridLines()) {
          <line x1="0" y1="16" x2="320" y2="16" stroke="rgb(var(--n-ink) / 0.04)" stroke-width="1" />
          <line x1="0" y1="32" x2="320" y2="32" stroke="rgb(var(--n-ink) / 0.04)" stroke-width="1" />
          <line x1="0" y1="48" x2="320" y2="48" stroke="rgb(var(--n-ink) / 0.04)" stroke-width="1" />
        }

        @for (bar of computedBars(); track $index) {
          <rect
            [attr.x]="bar.x"
            [attr.y]="bar.y"
            [attr.width]="bar.width"
            [attr.height]="bar.height"
            [attr.rx]="bar.rx"
            [attr.fill]="'url(#' + gradientId + ')'"
            [attr.opacity]="bar.opacity"
          >
            <svg:title>{{ bar.value }}</svg:title>
          </rect>
        }
      </svg>

      @if (labels(); as range) {
        <div class="n-bar-chart__labels">
          <span class="n-bar-chart__label-item">{{ range.start }}</span>
          <span class="n-bar-chart__label-item">{{ range.end }}</span>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-bar-chart {
        display: grid;
        width: 100%;
      }

      .n-bar-chart__labels {
        display: flex;
        justify-content: space-between;
        margin-top: var(--n-space-2, 8px);
      }

      .n-bar-chart__label-item {
        color: var(--n-text-3);
        font-family: var(--n-font-mono, monospace);
        font-size: var(--n-font-size-10, 10px);
        font-weight: var(--n-font-weight-medium, 500);
        line-height: 1.2;
      }
    `,
  ],
})
export class NBarChart {
  protected readonly gradientId = `n-bar-chart-${++barChartId}`;

  /** What the chart shows. Without it, screen readers skip the chart. */
  readonly ariaLabel = input('');
  /** Value of a full bar. Defaults to 100, or to the highest value above it. */
  readonly max = input<number | undefined>(undefined);
  /** Value of each bar, from left to right. */
  readonly data = input<readonly number[]>([]);
  /** Height of the chart in pixels. */
  readonly height = input<number>(64);
  /** Shows horizontal guide lines. */
  readonly gridLines = input(true, { transform: booleanAttribute });
  /** Texts below the first and last bars. */
  readonly labels = input<{ start: string; end: string } | undefined>(undefined);

  readonly computedBars = computed(() => {
    const vals = this.data();
    const n = vals.length;
    const svgWidth = 320;
    const svgHeight = 64;

    if (n === 0) return [];

    const max = Math.max(1, this.max() ?? Math.max(100, ...vals));
    const step = svgWidth / n;
    const barWidth = Math.max(2, step * 0.8);
    const rx = Math.min(3, barWidth / 4);

    return vals.map((val, i) => {
      const heightVal = Math.min(svgHeight, Math.max(2, (val / max) * svgHeight));
      const y = svgHeight - heightVal;
      const x = i * step + (step - barWidth) / 2;

      const opacity = n > 1 ? 0.55 + 0.45 * (i / (n - 1)) : 1.0;

      return {
        value: val,
        x,
        y,
        width: barWidth,
        height: heightVal,
        rx,
        opacity,
      };
    });
  });
}
