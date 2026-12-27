import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  input,
} from '@angular/core';

export type NButtonGroupVariant = 'connected' | 'standard';
export type NButtonGroupOrientation = 'horizontal' | 'vertical';

/**
 * Keeps related buttons together. In the connected variant they look like one
 * piece, and the selected or pressed button changes its corners with a spring.
 */
@Component({
  selector: 'n-button-group',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The buttons come from the app, so the styles have to reach them.
  encapsulation: ViewEncapsulation.None,
  host: {
    role: 'group',
    class: 'n-button-group',
    '[class.n-button-group--connected]': 'variant() === "connected"',
    '[class.n-button-group--vertical]': 'orientation() === "vertical"',
    '[class.n-button-group--full]': 'fullWidth()',
    '[attr.aria-label]': 'ariaLabel()',
  },
  template: `<ng-content />`,
  styles: [
    `
      .n-button-group {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--n-space-2, 8px);
        max-width: 100%;
      }

      .n-button-group--vertical {
        flex-direction: column;
        flex-wrap: nowrap;
        align-items: stretch;
      }

      .n-button-group--full {
        display: flex;
      }

      .n-button-group--full:not(.n-button-group--vertical) > * {
        flex: 1 1 0;
      }

      .n-button-group--vertical > n-button > .n-button,
      .n-button-group--full > n-button > .n-button {
        width: 100%;
      }

      .n-button-group--connected {
        gap: 3px;
      }

      /* Keeps the focus outline over the next button. */
      .n-button-group--connected > :focus-within {
        position: relative;
        z-index: 1;
      }

      /*
       * The class appears twice to win over the styles of NButton. The round
       * corners use --n-morph-pill, about half of the height: next to a corner
       * of 9999px, the browser draws the other corners square.
       */
      .n-button-group.n-button-group--connected > n-button > .n-button,
      .n-button-group.n-button-group--connected > :is(button, a) {
        border-radius: var(--n-radius-sm, 8px);
        transition:
          border-radius var(--n-duration-spring-fast, 340ms)
            var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1)),
          transform var(--n-duration-spring-fast, 340ms)
            var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1)),
          background-color var(--n-duration-fast, 150ms) ease;
      }

      .n-button-group--connected:not(.n-button-group--vertical) > n-button:first-child > .n-button.n-button,
      .n-button-group--connected:not(.n-button-group--vertical) > :is(button, a):first-child {
        border-start-start-radius: var(--n-morph-pill, 28px);
        border-end-start-radius: var(--n-morph-pill, 28px);
      }

      .n-button-group--connected:not(.n-button-group--vertical) > n-button:last-child > .n-button.n-button,
      .n-button-group--connected:not(.n-button-group--vertical) > :is(button, a):last-child {
        border-start-end-radius: var(--n-morph-pill, 28px);
        border-end-end-radius: var(--n-morph-pill, 28px);
      }

      .n-button-group--connected.n-button-group--vertical > n-button:first-child > .n-button.n-button,
      .n-button-group--connected.n-button-group--vertical > :is(button, a):first-child {
        border-start-start-radius: var(--n-radius-lg, 16px);
        border-start-end-radius: var(--n-radius-lg, 16px);
      }

      .n-button-group--connected.n-button-group--vertical > n-button:last-child > .n-button.n-button,
      .n-button-group--connected.n-button-group--vertical > :is(button, a):last-child {
        border-end-start-radius: var(--n-radius-lg, 16px);
        border-end-end-radius: var(--n-radius-lg, 16px);
      }

      .n-button-group.n-button-group--connected > n-button > .n-button.n-button--selected.n-button--selected,
      .n-button-group.n-button-group--connected
        > :is(button, a):is([aria-pressed='true'], [aria-current='true'], .is-selected) {
        border-radius: var(--n-morph-pill, 28px);
      }

      .n-button-group.n-button-group--connected
        > n-button
        > .n-button.n-button.n-button:active:not(:disabled),
      .n-button-group.n-button-group--connected > :is(button, a):active:not(:disabled) {
        border-radius: var(--n-radius-md, 12px);
        transform: scaleX(1.04) scaleY(0.96);
      }

      @media (prefers-reduced-motion: reduce) {
        .n-button-group.n-button-group--connected > n-button > .n-button,
        .n-button-group.n-button-group--connected > :is(button, a) {
          transition: none;
        }

        .n-button-group.n-button-group--connected
          > n-button
          > .n-button.n-button.n-button:active:not(:disabled),
        .n-button-group.n-button-group--connected > :is(button, a):active:not(:disabled) {
          transform: none;
        }
      }
    `,
  ],
})
export class NButtonGroup {
  /** Buttons joined with a small gap, or separate buttons. */
  readonly variant = input<NButtonGroupVariant>('connected');
  /** Direction of the buttons. */
  readonly orientation = input<NButtonGroupOrientation>('horizontal');
  /** Fills the width of the container and gives every button the same width. */
  readonly fullWidth = input(false, { transform: booleanAttribute });
  /** Accessible name of the group. */
  readonly ariaLabel = input<string | null>(null);
}
