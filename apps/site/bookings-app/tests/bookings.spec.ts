import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {
  ApplicationRef,
  inputBinding,
  signal,
  twoWayBinding,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { describe, expect, it } from 'vitest';
import { bookingRules } from '../app/bookings/booking-rules';
import { BookingStore } from '../app/bookings/booking-store';
import { isoDay, nightsBetween, overlaps } from '../app/core/dates';
import type { Booking, BookingDraft, Stay } from '../app/core/models';
import { GuestStepper } from '../app/shared/guest-stepper';

const stay = { id: 'loft', maxGuests: 2 } as Stay;
const booking = { id: 'B-1', status: 'confirmed' } as Booking;

// #region pure
describe('dates', () => {
  it('counts nights across a month change', () => {
    const range = { checkIn: '2027-01-30', checkOut: '2027-02-02' };
    expect(nightsBetween(range)).toBe(3);
  });

  it('allows arriving on the day another guest leaves', () => {
    const first = { checkIn: '2027-01-01', checkOut: '2027-01-05' };
    const second = { checkIn: '2027-01-05', checkOut: '2027-01-08' };
    expect(overlaps(first, second)).toBe(false);
  });
});
// #endregion

// #region component
describe('GuestStepper', () => {
  it('stops at the maximum', async () => {
    const guests = signal(1);
    const fixture = TestBed.createComponent(GuestStepper, {
      bindings: [twoWayBinding('value', guests), inputBinding('max', () => 2)],
    });
    await fixture.whenStable();

    const more = fixture.nativeElement.querySelector(
      '[aria-label="More guests"]',
    ) as HTMLButtonElement;
    more.click();
    await fixture.whenStable();

    expect(guests()).toBe(2);
    expect(more.disabled).toBe(true);
  });
});
// #endregion

// #region rules
describe('booking rules', () => {
  const draft: BookingDraft = {
    checkIn: isoDay(1),
    checkOut: isoDay(3),
    guests: 2,
    name: 'Ada',
    email: 'ada@example.com',
  };

  function setup(change: Partial<BookingDraft> = {}) {
    const model = signal({ ...draft, ...change });
    return TestBed.runInInjectionContext(() =>
      form(model, bookingRules(() => stay)),
    );
  }

  it('accepts a complete booking', () => {
    expect(setup()().valid()).toBe(true);
  });

  it('rejects leaving on the day you arrive', () => {
    const checkOut = setup({ checkOut: draft.checkIn }).checkOut();
    expect(checkOut.getError('order')).toBeDefined();
  });

  it('rejects more guests than the stay takes', () => {
    expect(setup({ guests: 3 }).guests().getError('max')).toBeDefined();
  });
});
// #endregion

// #region store
describe('BookingStore', () => {
  it('puts the booking back when the server refuses to cancel', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const store = TestBed.inject(BookingStore);
    const http = TestBed.inject(HttpTestingController);

    TestBed.tick(); // Lets the resource send its request.
    http.expectOne('/api/bookings').flush([booking]);
    await TestBed.inject(ApplicationRef).whenStable();

    const cancelled = store.cancel(booking);
    expect(store.bookings()[0].status).toBe('cancelled');

    http
      .expectOne('/api/bookings/B-1')
      .flush(null, { status: 500, statusText: 'Server error' });

    expect(await cancelled).toBe(false);
    expect(store.bookings()[0].status).toBe('confirmed');
  });
});
// #endregion
