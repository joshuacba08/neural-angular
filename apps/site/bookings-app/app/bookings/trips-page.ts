import { CurrencyPipe } from '@angular/common';
import { Component, inject, injectAsync, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  NButton,
  NEmptyState,
  NIcon,
  NMessage,
  NTag,
} from '@neuralangular/angular-ui';
import type { Booking } from '../core/models';
import { BookingStore } from './booking-store';

@Component({
  selector: 'app-trips-page',
  imports: [
    CurrencyPipe,
    NButton,
    NEmptyState,
    NIcon,
    NMessage,
    NTag,
    RouterLink,
  ],
  // #region template
  template: `
    <div class="page-head">
      <div>
        <span class="page-kicker">YOUR ITINERARY</span>
        <h1>Upcoming &amp; past trips</h1>
      </div>
      <a class="ghost-btn" routerLink="/">
        Explore stays
        <n-icon name="arrow-right" size="xs" />
      </a>
    </div>

    @if (booked()) {
      <n-message severity="success">
        Booking <strong>{{ booked() }}</strong> is confirmed and added to your itinerary.
      </n-message>
    }
    @if (problem()) {
      <n-message severity="error" [text]="problem()" />
    }

    @if (store.error()) {
      <n-message severity="error" text="We could not load your trips.">
        <n-button variant="outline" size="sm" (click)="store.reload()">
          Try again
        </n-button>
      </n-message>
    } @else {
      <ul class="trips" [attr.aria-busy]="store.isLoading()">
        @for (booking of store.bookings(); track booking.id) {
          <li class="trip-card" [class.is-cancelled]="booking.status === 'cancelled'">
            <img class="trip-thumb" [src]="booking.stayImage" [alt]="booking.stayTitle" />
            <div class="trip-body">
              <div class="trip-top">
                <div>
                  <span class="trip-city">{{ booking.stayCity }}</span>
                  <h2>{{ booking.stayTitle }}</h2>
                </div>
                @switch (booking.status) {
                  @case ('confirmed') {
                    <n-tag severity="success" rounded icon="check" value="Confirmed" />
                  }
                  @case ('pending') {
                    <n-tag severity="warn" rounded icon="clock" value="Waiting for host" />
                  }
                  @case ('cancelled') {
                    <n-tag severity="secondary" rounded value="Cancelled" />
                  }
                  @default never;
                }
              </div>

              <p class="trip-meta">
                {{ booking.checkIn }} → {{ booking.checkOut }} ·
                {{ booking.guests }} {{ booking.guests === 1 ? 'guest' : 'guests' }} ·
                <strong>{{ booking.total | currency: 'USD' : 'symbol' : '1.0-0' }}</strong>
              </p>

              @if (booking.status !== 'cancelled') {
                <div class="row trip-actions">
                  <n-button variant="tonal" size="sm" (click)="addToCalendar(booking)">
                    <n-icon name="calendar" size="xs" />
                    Add to calendar (.ics)
                  </n-button>
                  <n-button variant="danger" size="sm" (click)="cancel(booking)">
                    Cancel trip
                  </n-button>
                </div>
              }
            </div>
          </li>
        } @empty {
          <li>
            <n-empty-state
              icon="calendar"
              [title]="store.isLoading() ? 'Loading your trips…' : 'No trips booked yet'"
              description="Explore curated stays and reserve your next getaway."
            >
              @if (!store.isLoading()) {
                <a class="ghost-btn" routerLink="/">Find a stay →</a>
              }
            </n-empty-state>
          </li>
        }
      </ul>
    }
  `,
  // #endregion
})
export class TripsPage {
  protected readonly store = inject(BookingStore);

  // Filled by the router from ?booked=
  readonly booked = input<string>();

  protected readonly problem = signal('');

  protected async cancel(booking: Booking): Promise<void> {
    this.problem.set('');
    if (!(await this.store.cancel(booking))) {
      this.problem.set(`We could not cancel ${booking.stayTitle}.`);
    }
  }

  // #region lazy
  // The code for this service is downloaded on the first click.
  private readonly calendar = injectAsync(() =>
    import('./calendar-export').then((m) => m.CalendarExport),
  );

  protected async addToCalendar(booking: Booking): Promise<void> {
    (await this.calendar()).download(booking);
  }
  // #endregion
}
