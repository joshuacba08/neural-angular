import { Component, input } from '@angular/core';

import type {
  NDividerAlign,
  NDividerLayout,
  NDividerType,
} from './divider.types.js';

/** Line that separates content, with an optional label. */
@Component({
  selector: 'n-divider',
  standalone: true,
  template: `
    <div
      class="n-divider"
      [class.n-divider--horizontal]="layout() === 'horizontal'"
      [class.n-divider--vertical]="layout() === 'vertical'"
      [class.n-divider--solid]="type() === 'solid'"
      [class.n-divider--dashed]="type() === 'dashed'"
      [class.n-divider--dotted]="type() === 'dotted'"
      [class.n-divider--align-start]="align() === 'start'"
      [class.n-divider--align-center]="align() === 'center'"
      [class.n-divider--align-end]="align() === 'end'"
      [class.n-divider--align-top]="align() === 'top'"
      [class.n-divider--align-bottom]="align() === 'bottom'"
    >
      <span
        class="n-divider__line n-divider__line--before"
        role="separator"
        [attr.aria-orientation]="layout()"
      ></span>
      <span class="n-divider__content"><ng-content /></span>
      <span class="n-divider__line n-divider__line--after" aria-hidden="true"></span>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      :host(:has(.n-divider--vertical)) {
        display: inline-flex;
        align-self: stretch;
      }

      .n-divider {
        --n-divider-style: solid;
        --n-divider-color: var(--n-border-1);
        display: flex;
        align-items: center;
      }

      .n-divider--dashed {
        --n-divider-style: dashed;
      }

      .n-divider--dotted {
        --n-divider-style: dotted;
      }

      .n-divider--horizontal {
        width: 100%;
        flex-direction: row;
        margin: var(--n-space-4) 0;
      }

      .n-divider--vertical {
        flex-direction: column;
        min-height: 24px;
        height: 100%;
        margin: 0 var(--n-space-4);
      }

      .n-divider__line {
        flex: 1 1 0;
        min-width: 0;
      }

      .n-divider--horizontal .n-divider__line {
        min-width: 16px;
      }

      .n-divider--horizontal .n-divider__line {
        border-top: 1px var(--n-divider-style) var(--n-divider-color);
      }

      .n-divider--vertical .n-divider__line {
        border-inline-start: 1px var(--n-divider-style) var(--n-divider-color);
        min-height: 12px;
      }

      .n-divider__content {
        display: inline-flex;
        align-items: center;
        gap: var(--n-space-2);
        padding: 0 var(--n-space-3);
        color: var(--n-text-3);
        font-family: var(--n-font-body);
        font-size: var(--n-font-size-12);
        font-weight: var(--n-font-weight-semibold);
        min-width: 0;
        text-align: center;
      }

      .n-divider--vertical .n-divider__content {
        padding: var(--n-space-2) 0;
      }

      .n-divider__content:empty {
        display: none;
      }

      /* Alignments */
      .n-divider--horizontal.n-divider--align-start .n-divider__line--before {
        flex: 0 0 24px;
      }

      .n-divider--horizontal.n-divider--align-end .n-divider__line--after {
        flex: 0 0 24px;
      }

      .n-divider--vertical.n-divider--align-top .n-divider__line--before {
        flex: 0 0 14px;
      }

      .n-divider--vertical.n-divider--align-bottom .n-divider__line--after {
        flex: 0 0 14px;
      }
    `,
  ],
})
export class NDivider {
  /** Divider orientation and ARIA aria-orientation value. */
  readonly layout = input<NDividerLayout>('horizontal');
  /** CSS border stroke style. */
  readonly type = input<NDividerType>('solid');
  /** Position of projected content along the divider. */
  readonly align = input<NDividerAlign>('center');
}
