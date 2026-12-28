import { Component, computed, input, numberAttribute } from '@angular/core';

import type { NSkeletonShape } from './skeleton.types.js';

/** Placeholder with the shape of content that is loading. */
@Component({
  selector: 'n-skeleton',
  standalone: true,
  template: `
    @for (line of lineIndexes(); track line) {
      <span class="n-skeleton__line"></span>
    }
  `,
  host: {
    class: 'n-skeleton',
    '[class.n-skeleton--circle]': "shape() === 'circle'",
    '[class.n-skeleton--text]': "shape() === 'text'",
    '[class.n-skeleton--lines]': 'lineIndexes().length > 0',
    '[style.width]': 'width()',
    '[style.height]': 'height()',
    '[style.border-radius]': 'radius()',
    '[attr.aria-hidden]': "'true'",
  },
  styles: [
    `
      :host,
      .n-skeleton__line {
        display: block;
        border-radius: 6px;
        background: linear-gradient(
          90deg,
          rgb(var(--n-ink) / 0.04) 0%,
          rgb(var(--n-ink) / 0.09) 50%,
          rgb(var(--n-ink) / 0.04) 100%
        );
        background-size: 200% 100%;
        animation: n-skeleton-wave 1.4s ease-in-out infinite;
      }

      :host(.n-skeleton--circle) {
        border-radius: 50%;
      }

      :host(.n-skeleton--text) {
        height: 9px;
        border-radius: 6px;
      }

      :host(.n-skeleton--lines) {
        display: grid;
        gap: 9px;
        height: auto;
        background: none;
        animation: none;
      }

      .n-skeleton__line {
        height: 9px;
      }

      /* A paragraph rarely ends at the edge. */
      .n-skeleton__line:last-child {
        width: 62%;
      }

      @media (prefers-reduced-motion: reduce) {
        :host,
        .n-skeleton__line {
          animation: none;
        }
      }

      @keyframes n-skeleton-wave {
        0% {
          background-position: 200% 0;
        }

        100% {
          background-position: -200% 0;
        }
      }

      @media (forced-colors: active) {
        :host(:not(.n-skeleton--lines)),
        .n-skeleton__line {
          outline: 1px dashed GrayText;
          outline-offset: -1px;
        }
      }
    `,
  ],
})
export class NSkeleton {
  /** Placeholder geometry. */
  readonly shape = input<NSkeletonShape>('rect');
  /** CSS width. */
  readonly width = input<string | undefined>(undefined);
  /** CSS height. */
  readonly height = input<string | undefined>(undefined);
  /** CSS border radius. */
  readonly radius = input<string | undefined>(undefined);
  /** Lines of a paragraph, with the last one shorter. Only for `text`. */
  readonly lines = input(1, { transform: numberAttribute });

  protected readonly lineIndexes = computed(() =>
    this.shape() === 'text' && this.lines() > 1
      ? Array.from({ length: this.lines() }, (_, index) => index)
      : [],
  );
}
