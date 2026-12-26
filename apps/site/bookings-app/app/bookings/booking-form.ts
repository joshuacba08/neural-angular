import { CurrencyPipe } from '@angular/common';
import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { apply, form, FormField, FormRoot } from '@angular/forms/signals';
import { Router } from '@angular/router';
import {
  NButton,
  NCard,
  NDatePicker,
  NIcon,
  NMessage,
} from '@neuralangular/angular-ui';
import { isoDay, nightsBetween, parseIsoDay, toIsoDay } from '../core/dates';
import type { BookingDraft, Stay } from '../core/models';
import { FieldErrors } from '../shared/field-errors';
import { GuestStepper } from '../shared/guest-stepper';
import { availabilityRule, bookingRules } from './booking-rules';
import { BookingStore } from './booking-store';

@Component({
  selector: 'app-booking-form',
  imports: [
    CurrencyPipe,
    FieldErrors,
    FormField,
    FormRoot,
    GuestStepper,
    NButton,
    NCard,
    NDatePicker,
    NIcon,
    NMessage,
  ],
  // #region template
  template: `
    <n-card variant="elevated">
      <div class="booking-card-inner">
        <div class="booking-head">
          <span class="booking-rate">
            <strong>{{ stay().pricePerNight | currency: 'USD' : 'symbol' : '1.0-0' }}</strong>
            <span>/ night</span>
          </span>
          <span class="booking-rating">
            <n-icon name="star" size="xs" />
            {{ stay().rating.toFixed(1) }}
          </span>
        </div>

        <div class="quick-dates-row" role="group" aria-label="Quick date presets">
          <button type="button" class="quick-date-pill" (click)="applyPreset(2, 5)">
            ✦ Next 3 nights (free)
          </button>
          <button type="button" class="quick-date-pill quick-date-pill--warn" (click)="applyPreset(7, 10)">
            Test clash (days 7–10)
          </button>
        </div>

        <form class="booking" [formRoot]="bookingForm">
          <n-datepicker
            label="Stay dates (Check-in – Check-out)"
            display="popup"
            selectionMode="range"
            [min]="today"
            placeholder="Select check-in & check-out"
            [value]="dateRange()"
            (valueChange)="onRangePicked($event)"
          />

          <app-field-errors [field]="bookingForm.checkIn" />
          @if (bookingForm.checkOut().pending()) {
            <n-message severity="info" size="small" text="Checking live availability with server…" />
          }
          <app-field-errors [field]="bookingForm.checkOut" />

          <div class="stepper-row">
            <span class="stepper-label">Guests (max {{ stay().maxGuests }})</span>
            <app-guest-stepper [formField]="bookingForm.guests" />
          </div>
          <app-field-errors [field]="bookingForm.guests" />

          <label class="ws-field">
            Full name
            <input
              class="ws-input"
              autocomplete="name"
              placeholder="Ada Lovelace"
              [formField]="bookingForm.name"
            />
          </label>
          <app-field-errors [field]="bookingForm.name" />

          <label class="ws-field">
            Email
            <input
              class="ws-input"
              type="email"
              autocomplete="email"
              placeholder="ada@wanderstay.dev"
              [formField]="bookingForm.email"
            />
          </label>
          <app-field-errors [field]="bookingForm.email" />

          @if (nights()) {
            <div class="price-breakdown">
              <div class="price-line">
                <span>
                  {{ stay().pricePerNight | currency: 'USD' : 'symbol' : '1.0-0' }} ×
                  {{ nights() }} {{ nights() === 1 ? 'night' : 'nights' }}
                </span>
                <span>{{ subtotal() | currency: 'USD' : 'symbol' : '1.0-0' }}</span>
              </div>
              <div class="price-line">
                <span>Cleaning &amp; service</span>
                <span>{{ stay().cleaningFee | currency: 'USD' : 'symbol' : '1.0-0' }}</span>
              </div>
              <div class="price-line price-line--total">
                <strong>Total</strong>
                <strong>{{ total() | currency: 'USD' : 'symbol' : '1.0-0' }}</strong>
              </div>
            </div>
          }

          <n-button
            type="submit"
            variant="gemini"
            size="lg"
            fullWidth
            [loading]="bookingForm().submitting()"
          >
            {{ stay().instantBook ? 'Reserve stay' : 'Request to book' }}
          </n-button>
        </form>
      </div>
    </n-card>
  `,
  // #endregion
})
export class BookingForm {
  private readonly store = inject(BookingStore);
  private readonly router = inject(Router);

  readonly stay = input.required<Stay>();
  readonly initialCheckIn = input('');
  readonly initialCheckOut = input('');
  readonly initialGuests = input(1);

  protected readonly today = parseIsoDay(isoDay(0)) ?? new Date();

  // #region form
  private readonly draft = linkedSignal<
    { checkIn: string; checkOut: string; guests: number },
    BookingDraft
  >({
    source: () => ({
      checkIn: this.initialCheckIn(),
      checkOut: this.initialCheckOut(),
      guests: this.initialGuests(),
    }),
    computation: (init, prev) => ({
      checkIn: init.checkIn || prev?.value.checkIn || '',
      checkOut: init.checkOut || prev?.value.checkOut || '',
      guests: Math.min(init.guests || 1, this.stay().maxGuests),
      name: prev?.value.name ?? '',
      email: prev?.value.email ?? '',
    }),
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
  protected readonly subtotal = computed(
    () => this.nights() * this.stay().pricePerNight,
  );
  protected readonly total = computed(() =>
    this.nights() > 0 ? this.subtotal() + this.stay().cleaningFee : 0,
  );
  // #endregion

  protected readonly dateRange = computed<[Date | null, Date | null] | null>(() => {
    const start = parseIsoDay(this.draft().checkIn);
    const end = parseIsoDay(this.draft().checkOut);
    return start || end ? [start, end] : null;
  });

  protected onRangePicked(value: [Date | null, Date | null] | null): void {
    const checkIn = Array.isArray(value) ? toIsoDay(value[0]) : '';
    const checkOut = Array.isArray(value) ? toIsoDay(value[1]) : '';
    this.draft.update((cur) => ({ ...cur, checkIn, checkOut }));
    if (checkOut) {
      this.bookingForm.checkOut().markAsTouched();
    }
  }

  protected applyPreset(startOffset: number, endOffset: number): void {
    this.draft.update((cur) => ({
      ...cur,
      checkIn: isoDay(startOffset),
      checkOut: isoDay(endOffset),
    }));
    this.bookingForm.checkIn().markAsTouched();
    this.bookingForm.checkOut().markAsTouched();
  }
}
