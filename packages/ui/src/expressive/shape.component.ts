import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';

import { NExpressiveIdService } from './expressive-ids.js';
import {
  NEURAL_EXPRESSIVE_SHAPES,
  type NExpressiveShapeName,
} from './expressive-shapes.js';

export type NShapeSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type NShapeTone = 'primary' | 'secondary' | 'tertiary' | 'gemini' | 'surface';

const SHAPE_SIZE_PX: Record<NShapeSize, number> = {
  xs: 28,
  sm: 40,
  md: 56,
  lg: 76,
  xl: 104,
};

/** Shape with a color of the theme, and an icon or initials inside. */
@Component({
  selector: 'n-shape',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.role]': 'accessibleName() ? "img" : null',
    '[attr.aria-label]': 'accessibleName()',
    '[attr.data-shape]': 'shape()',
    '[attr.data-tone]': 'tone()',
    '[class.n-shape--interactive]': 'interactive()',
    '[style.--n-shape-size]': 'dimensionPx() + "px"',
  },
  template: `
    <svg
      class="n-shape__svg"
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <defs>
        <linearGradient [attr.id]="gradId" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="var(--n-color-primary, #4285f4)" />
          <stop offset="50%" stop-color="var(--n-color-secondary, #7b5cf6)" />
          <stop offset="100%" stop-color="var(--n-color-tertiary, #d946ef)" />
        </linearGradient>
      </defs>
      <path class="n-shape__path" [attr.d]="shapePath()" [attr.fill]="resolvedFill()" />
    </svg>
    <span class="n-shape__content">
      <ng-content />
    </span>
  `,
  styles: [
    `
      :host {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        width: var(--n-shape-size);
        height: var(--n-shape-size);
        vertical-align: middle;
        user-select: none;
        transition: transform var(--n-duration-spring-fast, 340ms)
          var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1));
      }

      @media (hover: hover) {
        :host(.n-shape--interactive:hover) {
          transform: scale(1.08) rotate(8deg);
        }
      }

      :host(.n-shape--interactive:active) {
        transform: scale(0.92) rotate(-6deg);
      }

      .n-shape__svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
      }

      .n-shape__content {
        position: relative;
        z-index: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        font-size: calc(var(--n-shape-size) * 0.32);
        font-weight: 700;
        line-height: 1;
      }

      :host([data-tone='surface']) .n-shape__path {
        stroke: var(--n-border-2, rgba(255, 255, 255, 0.14));
        vector-effect: non-scaling-stroke;
      }

      :host([data-tone='surface']) .n-shape__content {
        color: var(--n-text-1, #ffffff);
      }

      @media (prefers-reduced-motion: reduce) {
        :host {
          transition-duration: 0.01ms;
        }
        :host(.n-shape--interactive:hover),
        :host(.n-shape--interactive:active) {
          transform: none;
        }
      }
    `,
  ],
})
export class NShape {
  /** Shape to draw. */
  readonly shape = input<NExpressiveShapeName>('squircle');
  /** Width and height: 28, 40, 56, 76 or 104px. The text inside follows it. */
  readonly size = input<NShapeSize>('md');
  /** Size in pixels, from 12, instead of `size`. */
  readonly customSize = input<number | undefined>(undefined);
  /** Color of the shape. */
  readonly tone = input<NShapeTone>('gemini');
  /**
   * Moves the shape with a spring under the pointer. It is only an effect: to
   * run an action, put the shape inside a button.
   */
  readonly interactive = input(false, { transform: booleanAttribute });
  /**
   * Accessible name. The shape becomes one image for screen readers, which then
   * do not read its content. Without it, they only read the content.
   */
  readonly label = input<string | undefined>(undefined);

  protected readonly gradId = inject(NExpressiveIdService).next('n-shape-grad');

  readonly dimensionPx = computed(() => {
    const explicit = this.customSize();
    if (typeof explicit === 'number' && Number.isFinite(explicit)) {
      return Math.max(12, Math.round(explicit));
    }
    return SHAPE_SIZE_PX[this.size()] ?? SHAPE_SIZE_PX.md;
  });

  private readonly shapeEntry = computed(
    () => NEURAL_EXPRESSIVE_SHAPES[this.shape()] ?? NEURAL_EXPRESSIVE_SHAPES.squircle,
  );

  readonly shapePath = computed(() => this.shapeEntry().path);

  protected readonly accessibleName = computed(() => this.label()?.trim() || null);

  readonly resolvedFill = computed(() => {
    switch (this.tone()) {
      case 'primary':
        return 'var(--n-color-primary, #4285f4)';
      case 'secondary':
        return 'var(--n-color-secondary, #7b5cf6)';
      case 'tertiary':
        return 'var(--n-color-tertiary, #d946ef)';
      case 'surface':
        return 'var(--n-surface-3, #1a1a2e)';
      default:
        return `url(#${this.gradId})`;
    }
  });
}
