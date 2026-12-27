import { Component, computed, input } from '@angular/core';

let sparklineId = 0;

/** Small line that shows a trend. */
@Component({
  selector: 'n-sparkline',
  standalone: true,
  template: `
    <div class="n-sparkline">
      <svg
        width="100%"
        height="26"
        viewBox="0 0 160 26"
        preserveAspectRatio="none"
        style="display: block;"
        [attr.role]="ariaLabel() ? 'img' : null"
        [attr.aria-label]="ariaLabel() || null"
        [attr.aria-hidden]="ariaLabel() ? null : 'true'"
      >
        <defs>
          <linearGradient [attr.id]="id + '-bv'" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--n-color-primary)" stop-opacity="0.5" />
            <stop offset="100%" stop-color="var(--n-color-secondary)" />
          </linearGradient>
          <linearGradient [attr.id]="id + '-vp'" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--n-color-secondary)" stop-opacity="0.5" />
            <stop offset="100%" stop-color="var(--n-color-tertiary)" />
          </linearGradient>
          <linearGradient [attr.id]="id + '-gg'" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#4F8EFF" stop-opacity="0.5" />
            <stop offset="100%" stop-color="#F43F5E" />
          </linearGradient>
        </defs>

        @if (pointsString()) {
          <polyline
            [attr.points]="pointsString()"
            fill="none"
            [attr.stroke]="strokeUrl()"
            stroke-width="1.5"
            vector-effect="non-scaling-stroke"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        }
      </svg>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-sparkline {
        width: 100%;
        height: 26px;
      }
    `,
  ],
})
export class NSparkline {
  protected readonly id = `n-sparkline-${++sparklineId}`;

  /** What the line shows. Without it, screen readers skip the line. */
  readonly ariaLabel = input('');
  /** Values of the line, oldest first. */
  readonly points = input<readonly number[]>([]);
  /** Color of the line. */
  readonly variant = input<'primary' | 'accent' | 'gemini'>('primary');

  readonly pointsString = computed(() => {
    const pts = this.points();
    const n = pts.length;
    if (n < 2) return '';

    const max = Math.max(...pts);
    const min = Math.min(...pts);
    const range = max - min;
    const svgWidth = 160;
    const svgHeight = 26;
    const padding = 4;
    const drawHeight = svgHeight - 2 * padding; // 18

    return pts
      .map((val, i) => {
        const x = i * (svgWidth / (n - 1));
        const y = range > 0
          ? (svgHeight - padding - ((val - min) / range) * drawHeight)
          : (svgHeight / 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  });

  readonly strokeUrl = computed(() => {
    switch (this.variant()) {
      case 'accent':
        return `url(#${this.id}-vp)`;
      case 'gemini':
        return `url(#${this.id}-gg)`;
      default:
        return `url(#${this.id}-bv)`;
    }
  });
}
