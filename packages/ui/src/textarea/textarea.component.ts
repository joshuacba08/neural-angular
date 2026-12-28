import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  linkedSignal,
  numberAttribute,
  output,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import { injectFieldId, NRequiredMark } from '../forms/field-parts.js';
import { NativeTextValueAccessor } from '../forms/native-text-value-accessor.js';
import type { NTextareaResize, NTextareaSize } from './textarea.types.js';

/**
 * Multi-line text field with label, hint and error. Works with Angular forms.
 */
@Component({
  selector: 'n-textarea',
  standalone: true,
  imports: [NRequiredMark],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NTextarea),
      multi: true,
    },
  ],
  template: `
    <div
      class="n-textarea-field"
      [class.n-textarea-field--sm]="size() === 'sm'"
      [class.n-textarea-field--md]="size() === 'md'"
      [class.n-textarea-field--lg]="size() === 'lg'"
      [class.n-textarea-field--invalid]="!!fieldError()"
      [class.n-textarea-field--disabled]="isDisabled()"
    >
      @if (label()) {
        <label class="n-textarea-field__label" [for]="textareaId"
          >{{ label() }}
          @if (required()) {
            <n-required-mark />
          }
        </label>
      }

      <textarea
        #nativeTextarea
        class="n-textarea-field__control"
        [class.n-textarea-field__control--resize-none]="resize() === 'none'"
        [class.n-textarea-field__control--resize-vertical]="
          resize() === 'vertical'
        "
        [class.n-textarea-field__control--resize-horizontal]="
          resize() === 'horizontal'
        "
        [class.n-textarea-field__control--resize-both]="resize() === 'both'"
        [id]="textareaId"
        [value]="displayValue()"
        [rows]="rows()"
        [attr.name]="name()"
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
      ></textarea>

      @if (descriptionId()) {
        <div class="n-textarea-field__footer">
          @if (fieldError()) {
            <p
              class="n-textarea-field__message n-textarea-field__message--error"
              [id]="messageId"
            >
              {{ fieldError() }}
            </p>
          } @else if (hint()) {
            <p class="n-textarea-field__message" [id]="messageId">
              {{ hint() }}
            </p>
          }
          @if (maxLength(); as max) {
            <span class="n-textarea-field__counter" [id]="counterId"
              ><bdi dir="ltr">{{ length() }} / {{ max }}</bdi></span
            >
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-textarea-field {
        display: grid;
        gap: var(--n-space-2);
      }

      .n-textarea-field__label {
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-textarea-field__control {
        box-sizing: border-box;
        width: 100%;
        min-width: 0;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font: inherit;
        line-height: 1.6;
        outline: none;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast),
          opacity var(--n-transition-fast);
      }

      .n-textarea-field__control::placeholder {
        color: var(--n-field-placeholder);
      }

      @media (hover: hover) {
        .n-textarea-field__control:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .n-textarea-field__control:focus-visible {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-textarea-field--sm .n-textarea-field__control {
        padding: var(--n-space-2) var(--n-space-3);
        font-size: var(--n-font-size-13);
      }

      .n-textarea-field--md .n-textarea-field__control {
        padding: var(--n-space-3) var(--n-space-4);
        font-size: var(--n-font-size-14);
      }

      .n-textarea-field--lg .n-textarea-field__control {
        padding: var(--n-space-4) var(--n-space-5);
        font-size: var(--n-font-size-15);
      }

      .n-textarea-field__control--resize-none {
        resize: none;
      }

      .n-textarea-field__control--resize-vertical {
        resize: vertical;
      }

      .n-textarea-field__control--resize-horizontal {
        resize: horizontal;
      }

      .n-textarea-field__control--resize-both {
        resize: both;
      }

      .n-textarea-field--invalid .n-textarea-field__control {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }

      .n-textarea-field--disabled > :not(.n-textarea-field__footer) {
        opacity: 0.58;
      }

      .n-textarea-field__message {
        margin: 0;
        color: var(--n-text-2);
        font-size: var(--n-font-size-12);
        line-height: 1.5;
      }

      .n-textarea-field__footer {
        display: flex;
        gap: var(--n-space-3);
      }

      .n-textarea-field__counter {
        margin-inline-start: auto;
        color: var(--n-text-2);
        font-size: var(--n-font-size-12);
        font-variant-numeric: tabular-nums;
        line-height: 1.5;
        white-space: nowrap;
      }

      .n-textarea-field__message--error {
        color: var(--n-color-danger);
      }
    `,
  ],
})
export class NTextarea implements ControlValueAccessor {
  readonly textareaId = injectFieldId('textarea');
  readonly messageId = `${this.textareaId}-message`;
  protected readonly counterId = `${this.textareaId}-counter`;

  /** Field label. */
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
  /** Name of the field in the form. */
  readonly name = input<string | undefined>(undefined);
  /** Longest text that the user can type. Shows a character count. */
  readonly maxLength = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) =>
      value == null || value === '' ? undefined : numberAttribute(value),
  });
  /** Current value. */
  readonly value = input('');
  /** Initial visible text rows. */
  readonly rows = input(4, { transform: numberAttribute });
  /** Padding and typography scale. */
  readonly size = input<NTextareaSize>('md');
  /** Disables editing. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows the value without letting the user change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Directions in which the user can resize the field. */
  readonly resize = input<NTextareaResize>('vertical');
  /** Emitted with the new value when the user changes it. */
  readonly valueChange = output<string>();

  private readonly nativeTextarea =
    viewChild<ElementRef<HTMLTextAreaElement>>('nativeTextarea');
  protected readonly form = new NativeTextValueAccessor(
    () => this.nativeTextarea()?.nativeElement,
  );
  protected readonly displayValue = computed(
    () => this.form.value() ?? this.value(),
  );
  protected readonly length = linkedSignal(() => this.displayValue().length);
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
    const ids = [
      this.fieldError() || this.hint() ? this.messageId : '',
      this.maxLength() ? this.counterId : '',
    ];
    return ids.filter(Boolean).join(' ') || null;
  }

  handleInput(event: Event): void {
    const value = this.form.handleInput(event);
    this.length.set(value.length);
    this.valueChange.emit(value);
  }
}
