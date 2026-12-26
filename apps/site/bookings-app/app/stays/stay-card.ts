import { CurrencyPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Stay } from '../core/models';

// #region card
@Component({
  selector: 'app-stay-card',
  imports: [CurrencyPipe, RouterLink],
  host: { '[style.view-transition-name]': 'transitionName()' },
  template: `
    <h3>
      <a [routerLink]="['/stays', stay().id]">{{ stay().title }}</a>
    </h3>
    <p class="muted">{{ stay().city }}, {{ stay().country }}</p>
    <p>{{ stay().summary }}</p>
    <p class="row">
      <strong
        >{{ stay().pricePerNight | currency: 'USD' : 'symbol' : '1.0-0' }} a
        night</strong
      >
      <span>Up to {{ stay().maxGuests }} guests</span>
    </p>
  `,
})
export class StayCard {
  readonly stay = input.required<Stay>();

  protected readonly transitionName = computed(() => `stay-${this.stay().id}`);
}
// #endregion
