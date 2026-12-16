import {
  APP_ID,
  booleanAttribute,
  Component,
  inject,
  InjectionToken,
  input,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';

const FIELD_IDS = new InjectionToken('Neural field IDs', {
  providedIn: 'root',
  factory: () => ({ next: 0 }),
});

/** Unique ID for a control, equal on the server and in the browser. */
export function injectFieldId(control: string): string {
  return `n-${control}-${inject(APP_ID)}-${++inject(FIELD_IDS).next}`;
}

/**
 * Asterisk of a required field. Roles without `aria-required`, such as `group`,
 * need `spoken` to include the state in the accessible name.
 */
@Component({
  selector: 'n-required-mark',
  standalone: true,
  template: `<span aria-hidden="true">&ngsp;*</span>
    @if (spoken()) {
      <span class="n-required-mark__text">{{ ' (' + t.required + ')' }}</span>
    }`,
  styles: `
    :host {
      color: var(--n-color-danger);
    }

    .n-required-mark__text {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  `,
})
export class NRequiredMark {
  protected readonly t = injectNeuralMessages();
  readonly spoken = input(false, { transform: booleanAttribute });
}

/** Visible name of a control made of several elements, such as a rating. */
@Component({
  selector: 'n-field-label',
  standalone: true,
  imports: [NRequiredMark],
  template: `{{ label() }}
    @if (required()) {
      <n-required-mark spoken />
    }`,
  styles: `
    :host {
      display: block;
      margin-block-end: var(--n-space-2);
      color: var(--n-text-1);
      font-size: var(--n-font-size-13);
      font-weight: var(--n-font-weight-semibold);
    }
  `,
})
export class NFieldLabel {
  readonly label = input.required<string>();
  readonly required = input(false);
}

/** Help or error text below a control. The error replaces the hint. */
@Component({
  selector: 'n-field-message',
  standalone: true,
  host: { '[class.n-field-message--error]': '!!error()' },
  template: `{{ error() || hint() }}`,
  styles: `
    :host {
      display: block;
      margin-block-start: var(--n-space-2);
      color: var(--n-text-2);
      font-size: var(--n-font-size-12);
      line-height: 1.5;
    }

    :host(.n-field-message--error) {
      color: var(--n-color-danger);
    }
  `,
})
export class NFieldMessage {
  readonly hint = input<string | undefined>(undefined);
  readonly error = input<string | undefined>(undefined);
}
