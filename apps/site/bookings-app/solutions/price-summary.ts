import { Component, computed, input } from '@angular/core';
import type { Stay } from '../app/core/models';

// #region solution
@Component({
  selector: 'app-price-summary',
  template: `
    @if (summary(); as prices) {
      <p>From {{ prices.lowest }} to {{ prices.highest }} USD a night</p>
    }
  `,
})
export class PriceSummary {
  readonly stays = input.required<Stay[]>();

  protected readonly summary = computed(() => {
    const prices = this.stays().map((stay) => stay.pricePerNight);
    return prices.length
      ? { lowest: Math.min(...prices), highest: Math.max(...prices) }
      : undefined;
  });
}
// #endregion
