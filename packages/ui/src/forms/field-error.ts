import { formatDate, formatNumber, isPlatformBrowser } from '@angular/common';
import {
  computed,
  ElementRef,
  inject,
  Injector,
  LOCALE_ID,
  numberAttribute,
  PLATFORM_ID,
  type Signal,
} from '@angular/core';
import { FORM_FIELD, type ValidationError } from '@angular/forms/signals';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import type { NeuralMessages } from '../i18n/neural-messages.js';

const FOCUSABLE =
  ':is(input, textarea, select, button, [tabindex]):not(:disabled, [tabindex="-1"], [type="hidden"])';

/** Transform of a limit. The default value is used without a limit in the form. */
export function limitAttribute(fallback: number): (value: unknown) => number {
  return (value) => (value == null ? fallback : numberAttribute(value));
}

/**
 * Makes `focus()` of the host go to its control. Signal Forms calls it in
 * `focusBoundControl()`, and the host itself cannot have the focus.
 */
export function delegateFieldFocus(): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    return;
  }
  host.focus = (options) => {
    const controls = [...host.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (item) => item.getClientRects().length > 0,
    );
    const control =
      controls.find((item) => item.matches('[type="radio"]:checked')) ??
      controls.find((item) =>
        item.matches('[role="combobox"], input, textarea'),
      ) ??
      controls[0];
    control?.focus(options);
  };
}

/**
 * Error text of a field: its `error` input or, with `[formField]`, the first
 * error of the form after the person leaves the field.
 */
export function injectFieldError(
  error: Signal<string | undefined>,
): Signal<string | undefined> {
  delegateFieldFocus();
  const injector = inject(Injector);
  const locale = inject(LOCALE_ID);
  const messages = injectNeuralMessages();
  // `[formField]` needs the field to create itself, so it is read later.
  const formField = computed(() =>
    injector.get(FORM_FIELD, null, { self: true, optional: true }),
  );

  return computed(() => {
    const own = error();
    const form = formField();
    if (own !== undefined || !form?.state().touched()) {
      return own;
    }
    const first = form.errors()[0];
    return first && (first.message ?? defaultMessage(first, messages, locale));
  });
}

function defaultMessage(
  error: ValidationError,
  messages: NeuralMessages,
  locale: string,
): string {
  const values = error as unknown as Record<string, number & Date>;
  const number = (key: string) => formatNumber(values[key], locale);
  const date = (key: string) => formatDate(values[key], 'mediumDate', locale);
  switch (error.kind) {
    case 'required':
      return messages.errorRequired;
    case 'email':
      return messages.errorEmail;
    case 'min':
      return messages.errorMin(number('min'));
    case 'max':
      return messages.errorMax(number('max'));
    case 'minDate':
      return messages.errorMinDate(date('minDate'));
    case 'maxDate':
      return messages.errorMaxDate(date('maxDate'));
    case 'minLength':
      return messages.errorMinLength(values['minLength']);
    case 'maxLength':
      return messages.errorMaxLength(values['maxLength']);
    default:
      return messages.errorInvalid;
  }
}
