import { Directive, input } from '@angular/core';

/** Marks an icon inside an `n-icon-field`. */
@Directive({
  selector: '[nInputIcon]',
  standalone: true,
})
export class NInputIcon {
  /** Side of the field where the icon appears. */
  readonly position = input<'prefix' | 'suffix'>('prefix');
}
