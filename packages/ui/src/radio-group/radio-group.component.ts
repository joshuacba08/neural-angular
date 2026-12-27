import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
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

export type NRadioValue = string | number | boolean;

export interface NRadioOption<T extends NRadioValue = NRadioValue> {
  value: T;
  label: string;
  /** Help text below the label. */
  description?: string;
  disabled?: boolean;
}

/** Direction in which the options follow each other. */
export type NRadioGroupOrientation = 'vertical' | 'horizontal';

/** Set of options of which one can be selected. Works with Angular forms. */
@Component({
  selector: 'n-radio-group',
  standalone: true,
  imports: [NFieldMessage, NRequiredMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NRadioGroup),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    <fieldset
      class="n-radio-group"
      [class.n-radio-group--invalid]="!!fieldError()"
      [class.n-radio-group--horizontal]="orientation() === 'horizontal'"
      role="radiogroup"
      [disabled]="isDisabled()"
      [attr.aria-readonly]="readonly() ? 'true' : null"
      [attr.aria-labelledby]="legendId"
      [attr.aria-required]="required() ? 'true' : null"
      [attr.aria-invalid]="fieldError() ? 'true' : null"
      [attr.aria-describedby]="descriptionId()"
    >
      <legend class="n-radio-group__legend" [id]="legendId">
        {{ label() }}
        @if (required()) {
          <n-required-mark />
        }
      </legend>
      <div class="n-radio-group__options">
        @for (option of options(); track option.value; let index = $index) {
          <label
            class="n-radio-group__option"
            [class.n-radio-group__option--disabled]="
              isDisabled() || option.disabled
            "
          >
            <input
              type="radio"
              class="n-radio-group__input"
              [name]="groupName"
              [value]="option.value"
              [checked]="selectedValue() === option.value"
              [defaultChecked]="selectedValue() === option.value"
              [disabled]="option.disabled ?? false"
              [attr.aria-labelledby]="
                option.description ? optionId(index, 'label') : null
              "
              [attr.aria-describedby]="
                option.description ? optionId(index, 'description') : null
              "
              (click)="handleClick($event)"
              (change)="selectOption(option)"
            />
            <span class="n-radio-group__text">
              <span [id]="optionId(index, 'label')">{{ option.label }}</span>
              @if (option.description) {
                <span
                  class="n-radio-group__description"
                  [id]="optionId(index, 'description')"
                  >{{ option.description }}</span
                >
              }
            </span>
          </label>
        }
      </div>
    </fieldset>
    @if (descriptionId(); as id) {
      <n-field-message [id]="id" [hint]="hint()" [error]="fieldError()" />
    }
  `,
  styles: `
    :host {
      display: block;
    }

    .n-radio-group {
      min-inline-size: 0;
      margin: 0;
      padding: 0;
      border: 0;
      color: var(--n-text-1, inherit);
      font-size: var(--n-font-size-14, 14px);
    }

    .n-radio-group__legend {
      margin-block-end: var(--n-space-2, 8px);
      padding: 0;
      font-weight: var(--n-font-weight-semibold, 600);
    }

    .n-radio-group__options {
      display: grid;
      gap: var(--n-space-2, 8px);
      justify-items: start;
    }

    .n-radio-group--horizontal .n-radio-group__options {
      display: flex;
      flex-wrap: wrap;
      gap: var(--n-space-2, 8px) var(--n-space-5, 20px);
    }

    .n-radio-group__text {
      display: grid;
      gap: 2px;
      min-inline-size: 0;
    }

    .n-radio-group__description {
      color: var(--n-text-2, GrayText);
      font-size: var(--n-font-size-12, 12px);
      line-height: 1.45;
    }

    .n-radio-group__option {
      display: inline-flex;
      align-items: baseline;
      gap: var(--n-space-2, 8px);
      cursor: pointer;
      padding-block: max(0px, calc((var(--n-touch-target, 0px) - 1lh) / 2));
    }

    .n-radio-group__input {
      flex: none;
      inline-size: 1em;
      block-size: 1em;
      margin: 0;
      font: inherit;
      accent-color: var(--n-color-primary, #4285f4);
      cursor: inherit;
    }

    /* A shadow follows the native shape; an outline is always square. */
    .n-radio-group--invalid .n-radio-group__input {
      filter: drop-shadow(0 0 1px var(--n-color-danger))
        drop-shadow(0 0 1px var(--n-color-danger))
        drop-shadow(0 0 1px var(--n-color-danger));
    }

    .n-radio-group__input:focus-visible {
      outline: 2px solid var(--n-color-primary, #4285f4);
      outline-offset: 2px;
    }

    .n-radio-group__option--disabled {
      color: var(--n-text-2, GrayText);
      cursor: not-allowed;
    }
  `,
})
export class NRadioGroup<
  T extends NRadioValue = NRadioValue,
> implements ControlValueAccessor {
  /** Legend label for the radio fieldset. */
  readonly label = input.required<string>();
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Typed choices supporting per-option disabled flag. */
  readonly options = input.required<readonly NRadioOption<T>[]>();
  /** Whether the options go one below the other or side by side. */
  readonly orientation = input<NRadioGroupOrientation>('vertical');
  /** Selected option value. */
  readonly value = input<T | null>(null);
  /** Disables the entire radio group. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Validation stays in your form. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Emitted with the value of the option that the user selects. */
  readonly valueChange = output<T>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly disabledByForm = signal(false);
  protected readonly groupName = injectFieldId('radio');
  protected readonly legendId = `${this.groupName}-legend`;
  private readonly messageId = `${this.groupName}-message`;
  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
  );
  protected readonly selectedValue = linkedSignal(() => this.value());
  protected readonly isDisabled = computed(
    () => this.disabled() || this.disabledByForm(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );
  private onChange: (value: T) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: T | null | undefined): void {
    this.selectedValue.set(value ?? null);
  }

  registerOnChange(onChange: (value: T) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.disabledByForm.set(disabled);
  }

  protected optionId(index: number, part: 'label' | 'description'): string {
    return `${this.groupName}-${index}-${part}`;
  }

  /** Native checkboxes and radios have no read-only state. */
  protected handleClick(event: Event): void {
    if (this.readonly()) {
      event.preventDefault();
    }
  }

  protected selectOption(option: NRadioOption<T>): void {
    if (
      this.isLocked() ||
      option.disabled ||
      option.value === this.selectedValue()
    ) {
      return;
    }
    this.selectedValue.set(option.value);
    this.onChange(option.value);
    this.valueChange.emit(option.value);
  }

  protected handleFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.onTouched();
    }
  }
}
