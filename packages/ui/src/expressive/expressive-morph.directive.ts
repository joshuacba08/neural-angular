import {
  booleanAttribute,
  computed,
  Directive,
  ElementRef,
  inject,
  input,
} from '@angular/core';

/**
 * Rounds the corners of a button, chip or link less, with a spring, while it is
 * pressed or selected.
 */
@Directive({
  selector: '[nExpressiveMorph]',
  standalone: true,
  host: {
    '[class.n-expressive-morph]': '!nExpressiveMorphDisabled()',
    '[class.is-selected]': 'nExpressiveSelected() === true',
    '[attr.aria-pressed]': 'pressed()',
    '[attr.aria-current]': 'current()',
  },
})
export class NExpressiveMorphDirective {
  /**
   * Turns the element into a toggle and says if it is on, with `aria-pressed`.
   * A link that is selected has `aria-current` instead.
   */
  readonly nExpressiveSelected = input<boolean | undefined>(undefined);
  /** Keeps the shape of the element still. */
  readonly nExpressiveMorphDisabled = input(false, { transform: booleanAttribute });

  private readonly isLink =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.nodeName === 'A';

  protected readonly pressed = computed(() => {
    const selected = this.nExpressiveSelected();
    return this.isLink || selected === undefined ? null : String(selected);
  });

  protected readonly current = computed(() =>
    this.isLink && this.nExpressiveSelected() ? 'true' : null,
  );
}
