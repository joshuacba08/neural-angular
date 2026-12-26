import {
  disabled,
  email,
  max,
  min,
  PathKind,
  required,
  schema,
  validate,
  validateHttp,
} from '@angular/forms/signals';
import { isoDay } from '../core/dates';
import type { BookingDraft, Stay } from '../core/models';

// #region rules
export const bookingRules = (stay: () => Stay) =>
  schema<BookingDraft>((path) => {
    required(path.checkIn, { message: 'Choose a check-in day' });
    validate(path.checkIn, ({ value }) =>
      value() && value() < isoDay()
        ? { kind: 'past', message: 'Check-in cannot be in the past' }
        : undefined,
    );

    disabled(path.checkOut, {
      when: ({ valueOf }) => !valueOf(path.checkIn),
    });
    required(path.checkOut, { message: 'Choose a check-out day' });
    validate(path.checkOut, ({ value, valueOf }) =>
      value() && value() <= valueOf(path.checkIn)
        ? { kind: 'order', message: 'Check-out must be after check-in' }
        : undefined,
    );

    min(path.guests, 1);
    max(path.guests, () => stay().maxGuests, {
      message: () => `This stay takes up to ${stay().maxGuests} guests`,
    });

    required(path.name, { message: 'Tell the host your name' });
    required(path.email, { message: 'We need an email to confirm' });
    email(path.email, { message: 'That does not look like an email' });
  });
// #endregion

// #region availability
export const availabilityRule = (stay: () => Stay) =>
  schema<BookingDraft>((path) => {
    validateHttp<string, { available: boolean }, PathKind.Child>(path.checkOut, {
      request: ({ value, valueOf }) => {
        const checkIn = valueOf(path.checkIn);
        return checkIn && value()
          ? {
              url: `/api/stays/${stay().id}/availability`,
              params: { checkIn, checkOut: value() },
            }
          : undefined;
      },
      onSuccess: ({ available }) =>
        available
          ? undefined
          : { kind: 'taken', message: 'Those dates are already taken' },
      onError: () => ({
        kind: 'unchecked',
        message: 'We could not check those dates. Try again.',
      }),
    });
  });
// #endregion
