import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import type { NFlowBackgroundVariant } from '@neuralangular/angular-flow/core';

import { NFlowStore } from '../../store/flow.store.js';

let backgroundCounter = 0;

/** Draws a repeating grid that follows canvas pan and zoom. */
@Component({
  selector: 'n-flow-background',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-background',
    'aria-hidden': 'true',
  },
  template: `
    <svg class="nf-background__svg" width="100%" height="100%">
      <defs>
        <pattern
          [attr.id]="patternId"
          [attr.x]="patternOffset().x"
          [attr.y]="patternOffset().y"
          [attr.width]="scaledGap()"
          [attr.height]="scaledGap()"
          patternUnits="userSpaceOnUse"
        >
          @switch (variant()) {
            @case ('dots') {
              <circle
                [attr.cx]="dotRadius()"
                [attr.cy]="dotRadius()"
                [attr.r]="dotRadius()"
                [attr.fill]="color()"
              />
            }
            @case ('lines') {
              <path
                [attr.d]="linesPath()"
                fill="none"
                [attr.stroke]="color()"
                [attr.stroke-width]="lineWidth()"
              />
            }
            @case ('cross') {
              <path
                [attr.d]="crossPath()"
                fill="none"
                [attr.stroke]="color()"
                [attr.stroke-width]="lineWidth()"
                stroke-linecap="round"
              />
            }
          }
        </pattern>
      </defs>
      <rect
        x="0"
        y="0"
        width="100%"
        height="100%"
        [attr.fill]="'url(#' + patternId + ')'"
      />
    </svg>
  `,
})
export class NFlowBackgroundComponent {
  private readonly store = inject(NFlowStore);

  /** Pattern used to draw the background grid. */
  readonly variant = input<NFlowBackgroundVariant>('dots');
  /** Distance between adjacent grid marks at unit zoom. */
  readonly gap = input(22, { transform: numberAttribute });
  /** Size of a grid mark at unit zoom. */
  readonly size = input(1.4, { transform: numberAttribute });
  /** CSS color of the grid marks. */
  readonly color = input<string>('var(--nf-grid-color, rgba(255, 255, 255, 0.14))');

  protected readonly patternId = `nf-bg-pattern-${++backgroundCounter}`;

  protected readonly scaledGap = computed(() =>
    Math.max(4, this.gap() * this.store.viewport().zoom),
  );

  protected readonly patternOffset = computed(() => {
    const vp = this.store.viewport();
    const g = this.scaledGap();
    return {
      x: vp.x % g,
      y: vp.y % g,
    };
  });

  protected readonly dotRadius = computed(() =>
    Math.max(0.6, this.size() * Math.min(this.store.viewport().zoom, 1.8)),
  );

  protected readonly lineWidth = computed(() =>
    Math.max(0.5, this.size() * 0.65),
  );

  protected readonly linesPath = computed(() => {
    const g = this.scaledGap();
    return `M ${g} 0 L 0 0 0 ${g}`;
  });

  protected readonly crossPath = computed(() => {
    const arm = Math.max(2, this.size() * 2.5 * Math.min(this.store.viewport().zoom, 1.5));
    const c = arm;
    return `M ${c - arm} ${c} L ${c + arm} ${c} M ${c} ${c - arm} L ${c} ${c + arm}`;
  });
}
