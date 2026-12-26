import { Component, computed, input, model } from '@angular/core';

// #region solution
@Component({
  selector: 'app-star-rating',
  host: { role: 'group', '[attr.aria-label]': 'label()' },
  template: `
    @for (star of stars(); track star) {
      <button
        type="button"
        [attr.aria-label]="star + ' out of ' + max()"
        [attr.aria-pressed]="star === value()"
        (click)="value.set(star)"
      >
        {{ star <= value() ? '★' : '☆' }}
      </button>
    }
  `,
})
export class StarRating {
  readonly label = input('Rating');
  readonly max = input(5);
  readonly value = model(0);

  protected readonly stars = computed(() =>
    Array.from({ length: this.max() }, (_, index) => index + 1),
  );
}
// #endregion
