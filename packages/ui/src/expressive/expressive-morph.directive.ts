import { Directive, booleanAttribute, input } from '@angular/core';

/**
 * Composable directive that adds Material 3 Expressive pill-to-squircle spring
 * shape morphing to any button, chip, link, or interactive surface.
 */
@Directive({
  selector: '[nExpressiveMorph]',
  standalone: true,
  host: {
    '[class.n-expressive-morph]': '!nExpressiveMorphDisabled()',
    '[class.is-selected]': 'nExpressiveSelected() === true',
    '[attr.aria-pressed]':
      'nExpressiveSelected() !== undefined ? (nExpressiveSelected() ? "true" : "false") : null',
  },
})
export class NExpressiveMorphDirective {
  /** Optional toggle pressed state; applies squircle morph and `aria-pressed`. */
  readonly nExpressiveSelected = input<boolean | undefined>(undefined);
  /** Temporarily disables the expressive morphing class on the host element. */
  readonly nExpressiveMorphDisabled = input(false, { transform: booleanAttribute });
}
