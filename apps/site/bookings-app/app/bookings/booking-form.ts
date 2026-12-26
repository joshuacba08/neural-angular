import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { apply, form, FormField, FormRoot } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { nightsBetween } from '../core/dates';
import type { BookingDraft, Stay } from '../core/models';
import { FieldErrors } from '../shared/field-errors';
import { GuestStepper } from '../shared/guest-stepper';
import { availabilityRule, bookingRules } from './booking-rules';
import { BookingStore } from './booking-store';

@Component({
  selector: 'app-booking-form',
  imports: [CurrencyPipe, FieldErrors, FormField, FormRoot, GuestStepper],
  // #region template
  template: `
    <h2>Book this stay</h2>
    <form class="booking" [formRoot]="bookingForm">
      <label>
        Check-in
        <input type="date" [formField]="bookingForm.checkIn" />
      </label>
      <app-field-errors [field]="bookingForm.checkIn" />

      <label>
        Check-out
        <input type="date" [formField]="bookingForm.checkOut" />
      </label>
      @if (bookingForm.checkOut().pending()) {
        <p class="muted" role="status">Checking those dates…</p>
      }
      <app-field-errors [field]="bookingForm.checkOut" />

      <app-guest-stepper [formField]="bookingForm.guests" />
      <app-field-errors [field]="bookingForm.guests" />

      <label>
        Name
        <input autocomplete="name" [formField]="bookingForm.name" />
      </label>
      <app-field-errors [field]="bookingForm.name" />

      <label>
        Email
        <input
          type="email"
          autocomplete="email"
          [formField]="bookingForm.email"
        />
      </label>
      <app-field-errors [field]="bookingForm.email" />

      @if (nights()) {
        <p>
          {{ nights() }} {{ nights() === 1 ? 'night' : 'nights' }} ·
          <strong>{{ total() | currency: 'USD' : 'symbol' : '1.0-0' }}</strong>
        </p>
      }

      <button class="primary" [disabled]="bookingForm().submitting()">
        {{ bookingForm().submitting() ? 'Booking…' : 'Book' }}
      </button>
    </form>
  `,
  // #endregion
})
export class BookingForm {
  private readonly store = inject(BookingStore);
  private readonly router = inject(Router);

  readonly stay = input.required<Stay>();

  // #region form
  private readonly draft = signal<BookingDraft>({
    checkIn: '',
    checkOut: '',
    guests: 1,
    name: '',
    email: '',
  });

  protected readonly bookingForm = form(
    this.draft,
    (path) => {
      apply(path, bookingRules(this.stay));
      apply(path, availabilityRule(this.stay));
    },
    {
      submission: {
        action: async (field) => {
          const result = await this.store.create({
            stayId: this.stay().id,
            ...field().value(),
          });
          if (!result.ok) {
            return {
              kind: 'server',
              message: result.message,
              fieldTree: field.checkOut,
            };
          }
          await this.router.navigate(['/trips'], {
            queryParams: { booked: result.booking.id },
          });
          return undefined;
        },
        onInvalid: (field) =>
          field().errorSummary()[0]?.fieldTree().focusBoundControl(),
      },
    },
  );
  // #endregion

  // #region derived
  protected readonly nights = computed(() => nightsBetween(this.draft()));
  protected readonly total = computed(
    () => this.nights() * this.stay().pricePerNight,
  );
  // #endregion

}
