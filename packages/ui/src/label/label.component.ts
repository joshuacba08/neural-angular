import {
  booleanAttribute,
  Component,
  input,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';

/** Label for a form control, with required, optional and error states. */
@Component({
  selector: 'n-label',
  standalone: true,
  template: `
    <label
      class="n-label"
      [class.n-label--sm]="size() === 'sm'"
      [class.n-label--lg]="size() === 'lg'"
      [class.n-label--disabled]="disabled()"
      [attr.aria-disabled]="disabled() || null"
      [class.n-label--invalid]="invalid()"
      [attr.for]="forId() || null"
    >
      <span class="n-label__text">
        <ng-content />
        @if (required()) {
          <span class="n-label__required" aria-hidden="true">*</span>
        }
        @if (optional() && !required()) {
          <span class="n-label__optional">{{ t.optional }}</span>
        }
      </span>
      @if (hint()) {
        <span class="n-label__hint">{{ hint() }}</span>
      }
    </label>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }

      .n-label {
        display: inline-flex;
        flex-direction: column;
        gap: 3px;
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold, 600);
        line-height: 1.35;
        cursor: pointer;
        user-select: none;
        transition: color var(--n-transition-fast);
      }

      .n-label--sm {
        font-size: var(--n-font-size-12, 0.75rem);
      }

      .n-label--lg {
        font-size: var(--n-font-size-15, 0.9375rem);
      }

      .n-label--invalid {
        color: var(--n-color-danger);
      }

      .n-label--disabled {
        opacity: 0.54;
        cursor: not-allowed;
      }

      .n-label__text {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .n-label__required {
        color: var(--n-color-danger);
        font-weight: 700;
      }

      .n-label__optional {
        font-size: var(--n-font-size-11);
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        padding: 1px 6px;
        border-radius: var(--n-radius-full, 999px);
        background: var(--n-surface-3);
        border: 1px solid var(--n-border-1);
        color: var(--n-text-2);
      }

      .n-label__hint {
        font-size: var(--n-font-size-12, 0.75rem);
        font-weight: 400;
        color: var(--n-text-2);
      }
    `,
  ],
})
export class NLabel {
  protected readonly t = injectNeuralMessages();
  /** Target control ID bound to native [attr.for]. */
  readonly forId = input<string>('');
  /** Renders required asterisk indicator. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Renders muted Optional pill badge when not required. */
  readonly optional = input(false, { transform: booleanAttribute });
  /** Shows the label as disabled. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows the label in the error color. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Typographic scale. */
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Optional sub-caption displayed below the label. */
  readonly hint = input('');
}
