import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  numberAttribute,
  output,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import { injectFieldId, NRequiredMark } from '../forms/field-parts.js';
import { NativeTextValueAccessor } from '../forms/native-text-value-accessor.js';
import type { NInputSize, NInputVariant } from './input.types.js';

/**
 * Single-line text field with label, hint and error. Works with Angular forms.
 */
@Component({
  selector: 'n-input',
  standalone: true,
  imports: [NRequiredMark],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NInput),
      multi: true,
    },
  ],
  template: `
    <div
      class="n-field"
      [class.n-field--sm]="size() === 'sm'"
      [class.n-field--md]="size() === 'md'"
      [class.n-field--lg]="size() === 'lg'"
      [class.n-field--filled]="variant() === 'filled'"
      [class.n-field--ghost]="variant() === 'ghost'"
      [class.n-field--invalid]="!!fieldError()"
      [class.n-field--disabled]="isDisabled()"
    >
      @if (label()) {
        <label class="n-field__label" [for]="inputId"
          >{{ label() }}
          @if (required()) {
            <n-required-mark />
          }
        </label>
      }

      <input
        #nativeInput
        class="n-field__control"
        [id]="inputId"
        [type]="type()"
        [value]="displayValue()"
        [attr.name]="name()"
        [attr.autocomplete]="autocomplete()"
        [attr.inputmode]="inputmode()"
        [attr.maxlength]="maxLength()"
        [attr.placeholder]="placeholder()"
        [attr.aria-label]="label() ? null : ariaLabel()"
        [disabled]="isDisabled()"
        [readOnly]="readonly()"
        [required]="required()"
        [attr.aria-invalid]="fieldError() ? 'true' : null"
        [attr.aria-describedby]="descriptionId()"
        (input)="handleInput($event)"
        (blur)="form.handleBlur()"
        (compositionstart)="form.handleCompositionStart()"
        (compositionend)="form.handleCompositionEnd($event)"
      />

      @if (fieldError()) {
        <p class="n-field__message n-field__message--error" [id]="messageId">
          {{ fieldError() }}
        </p>
      } @else if (hint()) {
        <p class="n-field__message" [id]="messageId">{{ hint() }}</p>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-field {
        display: grid;
        gap: var(--n-space-2);
        color: var(--n-text-1);
      }

      .n-field__label {
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-field__control {
        box-sizing: border-box;
        width: 100%;
        min-width: 0;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        letter-spacing: 0;
        outline: none;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast),
          opacity var(--n-transition-fast);
      }

      .n-field__control::placeholder {
        color: var(--n-field-placeholder);
      }

      @media (hover: hover) {
        .n-field__control:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .n-field__control:focus-visible {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-field--sm .n-field__control {
        min-height: max(34px, var(--n-touch-target, 0px));
        padding: 0 var(--n-space-3);
        font-size: var(--n-font-size-13);
      }

      .n-field--md .n-field__control {
        min-height: 44px;
        padding: 0 var(--n-space-4);
        font-size: var(--n-font-size-14);
      }

      .n-field--lg .n-field__control {
        min-height: 50px;
        padding: 0 var(--n-space-5);
        font-size: var(--n-font-size-15);
      }

      .n-field--filled .n-field__control {
        background: color-mix(in srgb, var(--n-surface-3) 92%, transparent);
      }

      .n-field--ghost .n-field__control {
        background: transparent;
      }

      .n-field--invalid .n-field__control {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }

      .n-field--disabled > :not(.n-field__message) {
        opacity: 0.58;
      }

      .n-field__message {
        margin: 0;
        color: var(--n-text-2);
        font-size: var(--n-font-size-12);
        line-height: 1.5;
      }

      .n-field__message--error {
        color: var(--n-color-danger);
      }
    `,
  ],
})
export class NInput implements ControlValueAccessor {
  readonly inputId = injectFieldId('input');
  readonly messageId = `${this.inputId}-message`;

  /** Visible field label linked to the input. */
  readonly label = input<string | undefined>(undefined);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Text shown while the field is empty. */
  readonly placeholder = input<string | undefined>(undefined);
  /** Accessible name when there is no visible `label`. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Name of the field in the form, which browsers also use for autofill. */
  readonly name = input<string | undefined>(undefined);
  /** What the browser can fill in, such as `email` or `off`. */
  readonly autocomplete = input<string | undefined>(undefined);
  /** On-screen keyboard to show, such as `numeric` or `decimal`. */
  readonly inputmode = input<string | undefined>(undefined);
  /** Longest text that the user can type. */
  readonly maxLength = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) =>
      value == null || value === '' ? undefined : numberAttribute(value),
  });
  /** Native HTML input type. */
  readonly type = input('text');
  /** Current value. */
  readonly value = input('');
  /** Control height rhythm. */
  readonly size = input<NInputSize>('md');
  /** Field surface treatment. */
  readonly variant = input<NInputVariant>('default');
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows the value without letting the user change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Emitted with the new value when the user changes it. */
  readonly valueChange = output<string>();

  private readonly nativeInput =
    viewChild<ElementRef<HTMLInputElement>>('nativeInput');
  protected readonly form = new NativeTextValueAccessor(
    () => this.nativeInput()?.nativeElement,
  );

  protected readonly displayValue = computed(
    () => this.form.value() ?? this.value(),
  );
  protected readonly isDisabled = computed(
    () => this.disabled() || this.form.disabled(),
  );

  writeValue(value: unknown): void {
    this.form.writeValue(value);
  }

  registerOnChange(onChange: (value: string) => void): void {
    this.form.registerOnChange(onChange);
  }

  registerOnTouched(onTouched: () => void): void {
    this.form.registerOnTouched(onTouched);
  }

  setDisabledState(disabled: boolean): void {
    this.form.setDisabledState(disabled);
  }

  descriptionId(): string | null {
    return this.fieldError() || this.hint() ? this.messageId : null;
  }

  handleInput(event: Event): void {
    this.valueChange.emit(this.form.handleInput(event));
  }
}
