import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
} from '@angular/core';

import { NExpressiveIdService } from './expressive-ids.js';

export type NWavyProgressSize = 'sm' | 'md' | 'lg';
export type NWavyProgressTone =
  | 'gemini'
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'danger';

const WAVY_HEIGHT_PX: Record<NWavyProgressSize, number> = {
  sm: 14,
  md: 20,
  lg: 28,
};

/**
 * Material 3 Expressive-inspired sinusoidal wavy progress indicator.
 * Supports determinate (`value` 0–100) and indeterminate modes using pure CSS + SVG
 * compositor transforms (zero JS timers, 100% SSR-safe, reduced-motion compliant).
 */
@Component({
  selector: 'n-wavy-progress',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'progressbar',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-valuemin]': '0',
    '[attr.aria-valuemax]': '100',
    '[attr.aria-valuenow]': 'indeterminate() ? null : clampedValue()',
    '[attr.data-indeterminate]': 'indeterminate() ? "true" : null',
    '[style.height.px]': 'heightPx()',
  },
  template: `
    <div class="n-wavy__track" aria-hidden="true"></div>
    <div
      class="n-wavy__mask"
      [class.n-wavy__mask--indeterminate]="indeterminate()"
      [style.width.%]="indeterminate() ? 42 : clampedValue()"
      aria-hidden="true"
    >
      <svg class="n-wavy__svg" viewBox="0 0 160 20" preserveAspectRatio="none">
        <defs>
          <linearGradient [attr.id]="gradId" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="var(--n-color-primary, #4285f4)" />
            <stop offset="50%" stop-color="var(--n-color-secondary, #7b5cf6)" />
            <stop offset="100%" stop-color="var(--n-color-tertiary, #d946ef)" />
          </linearGradient>
        </defs>
        <path
          class="n-wavy__wave"
          d="M0 10 Q10 2 20 10 T40 10 T60 10 T80 10 T100 10 T120 10 T140 10 T160 10"
          fill="none"
          [attr.stroke]="resolvedStroke()"
          stroke-width="3.6"
          stroke-linecap="round"
        />
      </svg>
    </div>
  `,
  styles: [
    `
      :host {
        position: relative;
        display: block;
        width: 100%;
        overflow: hidden;
      }

      .n-wavy__track {
        position: absolute;
        left: 0;
        right: 0;
        top: 50%;
        height: 4px;
        transform: translateY(-50%);
        border-radius: 9999px;
        background: var(--n-progress-bg, rgba(255, 255, 255, 0.1));
      }

      .n-wavy__mask {
        position: relative;
        height: 100%;
        overflow: hidden;
        transition: width var(--n-duration-spring-fast, 340ms)
          var(--n-spring-spatial-default, cubic-bezier(0.2, 0, 0, 1));
      }

      .n-wavy__mask--indeterminate {
        animation: n-wavy-slide 1.6s cubic-bezier(0.4, 0, 0.2, 1) infinite;
      }

      .n-wavy__svg {
        width: 200%;
        height: 100%;
        display: block;
        animation: n-wavy-flow 1.4s linear infinite;
      }

      @keyframes n-wavy-flow {
        from { transform: translateX(0); }
        to { transform: translateX(-25%); }
      }

      @keyframes n-wavy-slide {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(250%); }
      }

      @media (prefers-reduced-motion: reduce) {
        .n-wavy__svg,
        .n-wavy__mask--indeterminate {
          animation: none;
        }
        .n-wavy__mask {
          transition-duration: 0.01ms;
        }
      }
    `,
  ],
})
export class NWavyProgress {
  /** Progress completion percentage between `0` and `100` (ignored when `indeterminate` is true). */
  readonly value = input(0, { transform: numberAttribute });
  /** Renders a continuous sliding indeterminate wave when duration is unknown. */
  readonly indeterminate = input(false, { transform: booleanAttribute });
  /** Visual height token (`sm`, `md`, `lg`). */
  readonly size = input<NWavyProgressSize>('md');
  /** Stroke color tone from the Neural palette. */
  readonly tone = input<NWavyProgressTone>('gemini');
  /** Optional accessible label describing what is progressing. */
  readonly label = input<string | undefined>(undefined);

  protected readonly gradId = inject(NExpressiveIdService).next('n-wavy-grad');

  readonly heightPx = computed(() => WAVY_HEIGHT_PX[this.size()]);

  readonly clampedValue = computed(() => {
    const raw = this.value();
    if (!Number.isFinite(raw)) return 0;
    return Math.max(0, Math.min(100, raw));
  });

  readonly resolvedStroke = computed(() => {
    switch (this.tone()) {
      case 'primary':
        return 'var(--n-color-primary, #4285f4)';
      case 'secondary':
        return 'var(--n-color-secondary, #7b5cf6)';
      case 'success':
        return 'var(--n-color-success, #34a853)';
      case 'warning':
        return 'var(--n-color-warning, #fbbc05)';
      case 'danger':
        return 'var(--n-color-danger, #ea4335)';
      default:
        return `url(#${this.gradId})`;
    }
  });
}
