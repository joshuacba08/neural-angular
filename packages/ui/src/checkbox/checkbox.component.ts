import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import {
  injectFieldId,
  NFieldMessage,
  NRequiredMark,
} from '../forms/field-parts.js';

/** Checkbox with a visible label. Works with Angular forms. */
@Component({
  selector: 'n-checkbox',
  standalone: true,
  imports: [NFieldMessage, NRequiredMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NCheckbox),
      multi: true,
    },
  ],
  template: `
    <label
      class="n-checkbox"
      [class.n-checkbox--disabled]="isDisabled()"
      [class.n-checkbox--invalid]="!!fieldError()"
    >
      <input
        type="checkbox"
        class="n-checkbox__input"
        [checked]="isChecked()"
        [defaultChecked]="isChecked()"
        [indeterminate]="isIndeterminate()"
        [disabled]="isDisabled()"
        [attr.aria-readonly]="readonly() ? 'true' : null"
        (click)="handleClick($event)"
        [required]="required()"
        [attr.aria-invalid]="fieldError() ? 'true' : null"
        [attr.aria-describedby]="descriptionId()"
        (change)="handleChange($event)"
        (blur)="onTouched()"
      />
      <span
        >{{ label() }}
        @if (required()) {
          <n-required-mark />
        }
      </span>
    </label>
    @if (descriptionId(); as id) {
      <n-field-message [id]="id" [hint]="hint()" [error]="fieldError()" />
    }
  `,
  styles: `
    :host {
      display: inline-block;
    }

    .n-checkbox {
      display: inline-flex;
      align-items: baseline;
      gap: var(--n-space-2, 8px);
      color: var(--n-text-1, inherit);
      font-size: var(--n-font-size-14, 14px);
      cursor: pointer;
      padding-block: max(0px, calc((var(--n-touch-target, 0px) - 1lh) / 2));
    }

    .n-checkbox__input {
      flex: none;
      inline-size: 1em;
      block-size: 1em;
      margin: 0;
      font: inherit;
      accent-color: var(--n-color-primary, #4285f4);
      cursor: inherit;
    }

    /* A shadow follows the native shape; an outline is always square. */
    .n-checkbox--invalid .n-checkbox__input {
      filter: drop-shadow(0 0 1px var(--n-color-danger))
        drop-shadow(0 0 1px var(--n-color-danger))
        drop-shadow(0 0 1px var(--n-color-danger));
    }

    .n-checkbox__input:focus-visible {
      outline: 2px solid var(--n-color-primary, #4285f4);
      outline-offset: 2px;
    }

    .n-checkbox--disabled {
      color: var(--n-text-2, GrayText);
      cursor: not-allowed;
    }
  `,
})
export class NCheckbox implements ControlValueAccessor {
  /** Visible checkbox label. */
  readonly label = input.required<string>();
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Initial checked state when used standalone. */
  readonly checked = input(false, { transform: booleanAttribute });
  /**
   * Shows the mixed state, for a checkbox that selects a list of which only a
   * part is selected. The next click of the user ends it.
   */
  readonly indeterminate = input(false, { transform: booleanAttribute });
  /** Disables interaction and applies muted styling. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /**
   * Marks the field as required. To accept only a
   * checked box, use `Validators.requiredTrue` in your form.
   */
  readonly required = input(false, { transform: booleanAttribute });
  /** Emits updated boolean value on toggle. */
  readonly checkedChange = output<boolean>();

  private readonly messageId = `${injectFieldId('checkbox')}-message`;
  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
  );
  private readonly disabledByForm = signal(false);
  protected readonly isChecked = linkedSignal(() => this.checked());
  protected readonly isIndeterminate = linkedSignal(() => this.indeterminate());
  protected readonly isDisabled = computed(
    () => this.disabled() || this.disabledByForm(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );
  private onChange: (checked: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(value: unknown): void {
    this.isChecked.set(value === true);
  }

  registerOnChange(onChange: (checked: boolean) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.disabledByForm.set(disabled);
  }

  /** Native checkboxes and radios have no read-only state. */
  protected handleClick(event: Event): void {
    if (this.readonly()) {
      event.preventDefault();
    }
  }

  protected handleChange(event: Event): void {
    if (this.isLocked()) {
      return;
    }
    const checked = (event.target as HTMLInputElement).checked;
    this.isChecked.set(checked);
    this.isIndeterminate.set(false);
    this.onChange(checked);
    this.checkedChange.emit(checked);
  }
}
