import { Component, computed, input } from '@angular/core';
import type { NDonutSegment } from './data-card.types.js';

let donutChartId = 0;

/** Donut chart with an optional value in the center. */
@Component({
  selector: 'n-donut-chart',
  standalone: true,
  template: `
    <div class="n-donut-chart">
      <svg
        width="120"
        height="120"
        viewBox="0 0 120 120"
        style="flex-shrink: 0;"
        [attr.role]="centerText() ? 'img' : null"
        [attr.aria-label]="centerText() || null"
        [attr.aria-hidden]="centerText() ? null : 'true'"
      >
        <defs>
          <linearGradient [attr.id]="id + '-a'" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="var(--n-color-primary)" />
            <stop offset="100%" stop-color="var(--n-color-secondary)" />
          </linearGradient>
          <linearGradient [attr.id]="id + '-b'" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="var(--n-color-secondary)" />
            <stop offset="100%" stop-color="var(--n-color-tertiary)" />
          </linearGradient>
        </defs>

        <!-- Underlay / Track -->
        <circle cx="60" cy="60" r="44" fill="none" stroke="rgb(var(--n-ink) / 0.05)" stroke-width="14" />

        <!-- Segment circles -->
        @for (seg of computedSegments(); track $index) {
          <circle
            cx="60"
            cy="60"
            r="44"
            fill="none"
            [attr.stroke]="seg.strokeColor"
            stroke-width="14"
            stroke-linecap="round"
            stroke-dasharray="276.5"
            [attr.stroke-dashoffset]="seg.strokeDashoffset"
            [attr.transform]="seg.transform"
            [attr.opacity]="seg.strokeOpacity"
          />
        }

        <!-- Center labels -->
        @if (centerValue()) {
          <text
            x="60"
            y="56"
            text-anchor="middle"
            font-family="'JetBrains Mono', monospace"
            font-size="14"
            font-weight="700"
            fill="var(--n-text-1)"
          >
            {{ centerValue() }}
          </text>
        }
        @if (centerLabel()) {
          <text
            x="60"
            y="69"
            text-anchor="middle"
            font-family="'JetBrains Mono', monospace"
            font-size="8"
            fill="var(--n-text-3)"
          >
            {{ centerLabel() }}
          </text>
        }
      </svg>

      <!-- Legend -->
      <div class="n-donut-chart__legend">
        @for (seg of computedSegments(); track $index) {
          <div class="n-donut-chart__legend-item">
            <div class="n-donut-chart__dot" [class]="seg.legendDotClass" [style.background]="seg.dotColor"></div>
            <div class="n-donut-chart__legend-content">
              <div class="n-donut-chart__legend-label" [class.n-donut-chart__legend-label--muted]="seg.color === 'neutral'">
                {{ seg.label }}
              </div>
              @if (seg.displayValue) {
                <div class="n-donut-chart__legend-value">
                  {{ seg.displayValue }} &middot; {{ seg.value }}%
                </div>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-donut-chart {
        display: flex;
        gap: 22px;
        align-items: center;
        flex-wrap: wrap;
      }

      .n-donut-chart__legend {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .n-donut-chart__legend-item {
        display: flex;
        align-items: center;
        gap: 9px;
      }

      .n-donut-chart__dot {
        box-sizing: content-box;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        flex-shrink: 0;
      }

      .n-donut-chart__dot--blue-violet {
        background: linear-gradient(135deg, var(--n-color-primary) 0%, var(--n-color-secondary) 100%);
      }

      .n-donut-chart__dot--violet-pink {
        background: linear-gradient(135deg, var(--n-color-secondary) 0%, var(--n-color-tertiary) 100%);
        opacity: 0.6;
      }

      .n-donut-chart__dot--neutral {
        background: rgb(var(--n-ink) / 0.06);
        border: 1px solid rgb(var(--n-ink) / 0.1);
      }

      .n-donut-chart__legend-content {
        display: flex;
        flex-direction: column;
      }

      .n-donut-chart__legend-label {
        font-size: var(--n-font-size-13, 13px);
        color: var(--n-text-1, rgba(255, 255, 255, 0.92));
        line-height: 1.3;
      }

      .n-donut-chart__legend-label--muted {
        opacity: 0.45;
      }

      .n-donut-chart__legend-value {
        font-family: var(--n-font-mono, monospace);
        font-size: var(--n-font-size-10, 10px);
        color: var(--n-text-3);
        line-height: 1.4;
      }

      @media (forced-colors: active) {
        /* Each color is the data, and it matches the chart. */
        .n-donut-chart__dot {
          forced-color-adjust: none;
        }

        /* The browser does not change the color of the text of an SVG. */
        text {
          fill: CanvasText;
        }
      }
    `,
  ],
})
export class NDonutChart {
  /** Parts of the donut. Each value is a percentage. */
  readonly segments = input<ReadonlyArray<NDonutSegment>>([]);
  /** Main text in the center. */
  readonly centerValue = input<string>('');
  /** Secondary text in the center. */
  readonly centerLabel = input<string>('');

  protected readonly id = `n-donut-chart-${++donutChartId}`;
  protected readonly centerText = computed(() =>
    [this.centerValue(), this.centerLabel()].filter(Boolean).join(' '),
  );

  readonly computedSegments = computed(() => {
    const segs = this.segments();
    let accumulatedPercentage = 0;
    const totalCircumference = 2 * Math.PI * 44; // ~276.46

    return segs.map((segment) => {
      const percentage = segment.value;
      const strokeDashoffset = totalCircumference * (1 - percentage / 100);
      const rotation = -90 + (accumulatedPercentage / 100) * 360;

      accumulatedPercentage += percentage;

      let strokeColor = 'rgb(var(--n-ink) / 0.06)';
      let legendDotClass = 'n-donut-chart__dot--neutral';
      let strokeOpacity = '1.0';
      let dotColor: string | null = null;

      if (segment.color === 'blue-violet') {
        strokeColor = `url(#${this.id}-a)`;
        legendDotClass = 'n-donut-chart__dot--blue-violet';
      } else if (segment.color === 'violet-pink') {
        strokeColor = `url(#${this.id}-b)`;
        legendDotClass = 'n-donut-chart__dot--violet-pink';
        strokeOpacity = '0.55';
      } else if (segment.color && segment.color !== 'neutral') {
        strokeColor = segment.color;
        dotColor = segment.color;
        legendDotClass = '';
      }

      return {
        ...segment,
        strokeDashoffset,
        transform: `rotate(${rotation} 60 60)`,
        strokeColor,
        strokeOpacity,
        legendDotClass,
        dotColor,
      };
    });
  });
}
