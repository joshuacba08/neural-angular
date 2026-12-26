import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';

import { NExpressiveIdService } from './expressive-ids.js';
import { NEURAL_EXPRESSIVE_SHAPES } from './expressive-shapes.js';

export type NMorphLoaderSize = 'sm' | 'md' | 'lg';

const LOADER_SIZES: Record<NMorphLoaderSize, number> = {
  sm: 32,
  md: 48,
  lg: 68,
};

/**
 * Material 3 Expressive-inspired shape-morphing loading indicator.
 * Pure CSS + SVG compositor animation: zero JS timers, 100% SSR-safe, and WCAG reduced-motion aware.
 */
@Component({
  selector: 'n-morph-loader',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.role]': 'label() ? "status" : null',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : "true"',
    '[class.n-morph-loader--contained]': 'contained()',
    '[style.width.px]': 'dimensionPx()',
    '[style.height.px]': 'dimensionPx()',
  },
  template: `
    <div class="n-morph-loader__stage" aria-hidden="true">
      <svg class="n-morph-loader__svg" viewBox="0 0 100 100">
        <defs>
          <linearGradient [attr.id]="gradId" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="var(--n-color-primary, #4285f4)" />
            <stop offset="50%" stop-color="var(--n-color-secondary, #7b5cf6)" />
            <stop offset="100%" stop-color="var(--n-color-tertiary, #d946ef)" />
          </linearGradient>
        </defs>
        <path class="n-morph-loader__layer n-morph-loader__layer--1" [attr.d]="cloverPath" [attr.fill]="'url(#' + gradId + ')'" />
        <path class="n-morph-loader__layer n-morph-loader__layer--2" [attr.d]="cookiePath" [attr.fill]="'url(#' + gradId + ')'" />
        <path class="n-morph-loader__layer n-morph-loader__layer--3" [attr.d]="starburstPath" [attr.fill]="'url(#' + gradId + ')'" />
        <path class="n-morph-loader__layer n-morph-loader__layer--4" [attr.d]="squirclePath" [attr.fill]="'url(#' + gradId + ')'" />
      </svg>
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 9999px;
        flex: 0 0 auto;
      }

      :host(.n-morph-loader--contained) {
        background: var(--n-color-primary-alpha-10, rgba(66, 133, 244, 0.12));
        border: 1px solid var(--n-border-1, rgba(255, 255, 255, 0.08));
        padding: 8px;
        box-sizing: border-box;
      }

      .n-morph-loader__stage {
        width: 100%;
        height: 100%;
        animation: n-morph-spin 3.6s cubic-bezier(0.34, 1.35, 0.64, 1) infinite;
      }

      .n-morph-loader__svg {
        width: 100%;
        height: 100%;
        display: block;
      }

      .n-morph-loader__layer {
        transform-origin: 50% 50%;
        opacity: 0;
        animation: n-morph-cycle 3.6s var(--n-spring-spatial-default, cubic-bezier(0.34, 1.4, 0.64, 1)) infinite;
      }

      .n-morph-loader__layer--1 { animation-delay: 0s; }
      .n-morph-loader__layer--2 { animation-delay: -0.9s; }
      .n-morph-loader__layer--3 { animation-delay: -1.8s; }
      .n-morph-loader__layer--4 { animation-delay: -2.7s; }

      @keyframes n-morph-spin {
        0% { transform: rotate(0deg) scale(1); }
        25% { transform: rotate(90deg) scale(0.92); }
        50% { transform: rotate(180deg) scale(1.04); }
        75% { transform: rotate(270deg) scale(0.92); }
        100% { transform: rotate(360deg) scale(1); }
      }

      @keyframes n-morph-cycle {
        0%, 20% { opacity: 1; transform: scale(1); }
        25%, 95% { opacity: 0; transform: scale(0.62); }
        100% { opacity: 1; transform: scale(1); }
      }

      @media (prefers-reduced-motion: reduce) {
        .n-morph-loader__stage {
          animation-duration: 9s;
        }
        .n-morph-loader__layer {
          animation: none;
        }
        .n-morph-loader__layer--1 {
          opacity: 1;
        }
      }
    `,
  ],
})
export class NMorphLoader {
  /** Visual size token (`sm`, `md`, `lg`). */
  readonly size = input<NMorphLoaderSize>('md');
  /** Wraps the morphing silhouette in a soft circular tonal container. */
  readonly contained = input(true, { transform: booleanAttribute });
  /** Optional screen-reader status label for assistive technology. */
  readonly label = input<string | undefined>(undefined);

  protected readonly gradId = inject(NExpressiveIdService).next('n-morph-grad');
  protected readonly cloverPath = NEURAL_EXPRESSIVE_SHAPES.clover.path;
  protected readonly cookiePath = NEURAL_EXPRESSIVE_SHAPES.cookie.path;
  protected readonly starburstPath = NEURAL_EXPRESSIVE_SHAPES.starburst.path;
  protected readonly squirclePath = NEURAL_EXPRESSIVE_SHAPES.squircle.path;

  readonly dimensionPx = computed(() => LOADER_SIZES[this.size()]);
}
