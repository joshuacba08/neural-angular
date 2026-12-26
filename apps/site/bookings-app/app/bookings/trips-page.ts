import { CurrencyPipe } from '@angular/common';
import { Component, inject, injectAsync, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Booking } from '../core/models';
import { BookingStore } from './booking-store';

@Component({
  selector: 'app-trips-page',
  imports: [CurrencyPipe, RouterLink],
  // #region template
  template: `
    <h1>Your trips</h1>

    @if (booked()) {
      <p class="notice success" role="status">Booking {{ booked() }} is in.</p>
    }
    @if (problem()) {
      <p class="notice" role="alert">{{ problem() }}</p>
    }

    @if (store.error()) {
      <div class="notice" role="alert">
        <p>We could not load your trips.</p>
        <button type="button" (click)="store.reload()">Try again</button>
      </div>
    } @else {
      <ul class="trips" [attr.aria-busy]="store.isLoading()">
        @for (booking of store.bookings(); track booking.id) {
          <li>
            <h2>{{ booking.stayTitle }}</h2>
            <p>{{ booking.checkIn }} to {{ booking.checkOut }}</p>
            <p>
              {{ booking.total | currency: 'USD' : 'symbol' : '1.0-0' }} ·
              @switch (booking.status) {
                @case ('confirmed') {
                  <span class="tag ok">Confirmed</span>
                }
                @case ('pending') {
                  <span class="tag wait">Waiting for the host</span>
                }
                @case ('cancelled') {
                  <span class="tag">Cancelled</span>
                }
                @default never;
              }
            </p>
            @if (booking.status !== 'cancelled') {
              <p class="row">
                <button type="button" (click)="addToCalendar(booking)">
                  Add to calendar
                </button>
                <button type="button" (click)="cancel(booking)">Cancel</button>
              </p>
            }
          </li>
        } @empty {
          <li>
            @if (store.isLoading()) {
              Loading your trips…
            } @else {
              No trips yet. <a routerLink="/">Find a stay</a>
            }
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
