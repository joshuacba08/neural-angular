import { Component, computed, input, model, output } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';

// #region stepper
@Component({
  selector: 'app-guest-stepper',
  host: { role: 'group', '[attr.aria-label]': 'label()' },
  template: `
    <button
      type="button"
      aria-label="Fewer guests"
      [disabled]="!canRemove()"
      (click)="change(-1)"
    >
      −
    </button>
    <output>{{ value() }}</output>
    <button
      type="button"
      aria-label="More guests"
      [disabled]="!canAdd()"
      (click)="change(1)"
    >
      +
    </button>
  `,
})
export class GuestStepper implements FormValueControl<number> {
  readonly label = input('Guests');

  // The FormValueControl contract. Only value is required.
  readonly value = model(1);
  readonly min = input<number | undefined>(1);
  readonly max = input<number>();
  readonly disabled = input(false);
  readonly touch = output<void>();

  protected readonly canRemove = computed(
    () => !this.disabled() && this.value() > (this.min() ?? -Infinity),
  );
  protected readonly canAdd = computed(
    () => !this.disabled() && this.value() < (this.max() ?? Infinity),
  );

  protected change(step: number): void {
    this.value.update((guests) => guests + step);
    this.touch.emit();
  }
}
// #endregion
