import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  input,
} from '@angular/core';

export type NButtonGroupVariant = 'connected' | 'standard';
export type NButtonGroupOrientation = 'horizontal' | 'vertical';

/**
 * Material 3 Expressive-inspired connected button group.
 * Couples adjacent buttons with shared gaps and spring radius morphing when
 * individual items are pressed or selected.
 */
@Component({
  selector: 'n-button-group',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    role: 'group',
    class: 'n-button-group',
    '[class.n-button-group--connected]': 'variant() === "connected"',
    '[class.n-button-group--vertical]': 'orientation() === "vertical"',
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
      }

      .n-button-group--vertical {
        flex-direction: column;
        align-items: stretch;
      }

      .n-button-group--connected {
        gap: 3px;
      }

      .n-button-group--connected > n-button .n-button,
      .n-button-group--connected > button {
        border-radius: var(--n-radius-sm, 8px);
        transition:
          border-radius var(--n-duration-spring-fast, 340ms)
            var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1)),
          padding var(--n-duration-spring-fast, 340ms)
            var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1)),
          transform var(--n-duration-spring-fast, 340ms)
            var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1)),
          background-color var(--n-duration-fast, 150ms) ease;
      }

      .n-button-group--connected:not(.n-button-group--vertical) > :first-child .n-button,
      .n-button-group--connected:not(.n-button-group--vertical) > button:first-child {
        border-top-left-radius: var(--n-radius-full, 9999px);
        border-bottom-left-radius: var(--n-radius-full, 9999px);
      }

      .n-button-group--connected:not(.n-button-group--vertical) > :last-child .n-button,
      .n-button-group--connected:not(.n-button-group--vertical) > button:last-child {
        border-top-right-radius: var(--n-radius-full, 9999px);
        border-bottom-right-radius: var(--n-radius-full, 9999px);
      }

      .n-button-group--connected.n-button-group--vertical > :first-child .n-button,
      .n-button-group--connected.n-button-group--vertical > button:first-child {
        border-top-left-radius: var(--n-radius-lg, 16px);
        border-top-right-radius: var(--n-radius-lg, 16px);
      }

      .n-button-group--connected.n-button-group--vertical > :last-child .n-button,
      .n-button-group--connected.n-button-group--vertical > button:last-child {
        border-bottom-left-radius: var(--n-radius-lg, 16px);
        border-bottom-right-radius: var(--n-radius-lg, 16px);
      }

      .n-button-group--connected > n-button .n-button--selected,
      .n-button-group--connected > button[aria-pressed='true'],
      .n-button-group--connected > button.is-selected {
        border-radius: var(--n-radius-full, 9999px);
      }

      .n-button-group--connected > n-button .n-button:active:not(:disabled),
      .n-button-group--connected > button:active:not(:disabled) {
        border-radius: var(--n-radius-md, 12px);
        transform: scaleX(1.04) scaleY(0.96);
      }

      @media (prefers-reduced-motion: reduce) {
        .n-button-group--connected > n-button .n-button,
        .n-button-group--connected > button {
          transition: none;
        }
        .n-button-group--connected > n-button .n-button:active:not(:disabled),
        .n-button-group--connected > button:active:not(:disabled) {
          transform: none;
        }
      }
    `,
  ],
})
export class NButtonGroup {
  /** Visual coupling mode: `'connected'` (tight 3px gap + spring corner morph) or `'standard'`. */
  readonly variant = input<NButtonGroupVariant>('connected');
  /** Layout direction of grouped buttons. */
  readonly orientation = input<NButtonGroupOrientation>('horizontal');
  /** Optional accessible label describing the button group. */
  readonly ariaLabel = input<string | null>(null);
}
