import { CurrencyPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookingForm } from '../bookings/booking-form';
import type { Stay } from '../core/models';
import { NearbyStays } from './nearby-stays';

@Component({
  selector: 'app-stay-page',
  imports: [BookingForm, CurrencyPipe, NearbyStays, RouterLink],
  // #region template
  template: `
    <a routerLink="/">← All stays</a>

    @if (stay.hasValue()) {
      @let current = stay.value();

      <article class="stay" [style.view-transition-name]="'stay-' + id()">
        <h1>{{ current.title }}</h1>
        <p class="muted">
          {{ current.city }}, {{ current.country }} · {{ current.rating }} / 5
        </p>
        <p>{{ current.summary }}</p>
        <p>
          <strong>{{
            current.pricePerNight | currency: 'USD' : 'symbol' : '1.0-0'
          }}</strong>
          a night, up to {{ current.maxGuests }} guests
        </p>
      </article>

      <app-booking-form [stay]="current" />

      @defer (on viewport) {
        <app-nearby-stays [stays]="nearby()" />
      } @placeholder {
        <p class="muted">More stays in {{ current.city }}</p>
      }
    } @else if (stay.error()) {
      <div class="notice" role="alert">
        <p>We could not load this stay.</p>
        <button type="button" (click)="stay.reload()">Try again</button>
      </div>
    } @else {
      <p role="status">Loading stay…</p>
    }
  `,
  // #endregion
})
export class StayPage {
  // #region data
  // Filled by the router from /stays/:id.
  readonly id = input.required<string>();

  protected readonly stay = httpResource<Stay>(() => `/api/stays/${this.id()}`);

  // Waits for the stay, then loads others in the same city.
  private readonly sameCity = httpResource<Stay[]>(({ chain }) => {
    const stay = chain(this.stay);
    return stay && { url: '/api/stays', params: { city: stay.city } };
  });

  protected readonly nearby = computed(() =>
    this.sameCity.hasValue()
      ? this.sameCity.value().filter((other) => other.id !== this.id())
      : [],
  );
  // #endregion
}
