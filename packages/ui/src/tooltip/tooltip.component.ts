import { Component, inject, signal } from '@angular/core';

import { N_TOOLTIP_DATA } from './tooltip.tokens.js';

/**
 * Bubble rendered by the `nTooltip` directive.
 *
 * @docsPrivate
 */
@Component({
  selector: 'n-tooltip',
  standalone: true,
  template: `
    <div
      class="n-tooltip"
      role="tooltip"
      [attr.id]="data.id || null"
      [class]="'n-tooltip--' + position()"
      [style.--n-tooltip-arrow]="arrow()"
    >
      {{ text() }}
      <span class="n-tooltip__arrow" aria-hidden="true"></span>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-tooltip {
        position: relative;
        box-sizing: border-box;
        width: max-content;
        max-width: min(320px, calc(100vw - 16px));
        padding: 5px 10px;
        border: 1px solid var(--n-border-2);
        border-radius: 7px;
        background: var(--n-tooltip-bg);
        color: var(--n-text-1);
        box-shadow: var(--n-elevation-2);
        font-size: 11.5px;
        line-height: 1.45;
        overflow-wrap: anywhere;
      }

      .n-tooltip__arrow {
        position: absolute;
        width: 0;
        height: 0;
        border-style: solid;
        pointer-events: none;
      }

      .n-tooltip--top .n-tooltip__arrow {
        top: 100%;
        left: var(--n-tooltip-arrow, 50%);
        transform: translateX(-50%);
        border-width: 5px 5px 0;
        border-color: var(--n-tooltip-bg) transparent transparent;
      }

      .n-tooltip--bottom .n-tooltip__arrow {
        bottom: 100%;
        left: var(--n-tooltip-arrow, 50%);
        transform: translateX(-50%);
        border-width: 0 5px 5px;
        border-color: transparent transparent var(--n-tooltip-bg);
      }

      .n-tooltip--left .n-tooltip__arrow {
        left: 100%;
        top: var(--n-tooltip-arrow, 50%);
        transform: translateY(-50%);
        border-width: 5px 0 5px 5px;
        border-color: transparent transparent transparent var(--n-tooltip-bg);
      }

      .n-tooltip--right .n-tooltip__arrow {
        right: 100%;
        top: var(--n-tooltip-arrow, 50%);
        transform: translateY(-50%);
        border-width: 5px 5px 5px 0;
        border-color: transparent var(--n-tooltip-bg) transparent transparent;
      }
    `,
  ],
})
export class NTooltipComponent {
  readonly data = inject(N_TOOLTIP_DATA);
  readonly text = signal(this.data.text);
  /** Side of the trigger where the bubble is. */
  readonly position = signal(this.data.position ?? 'top');
  /** Distance from the start of the bubble to the arrow. */
  readonly arrow = signal<string | null>(null);
}
