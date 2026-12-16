import {
  APP_ID,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  InjectionToken,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export type NRadioValue = string | number | boolean;

export interface NRadioOption<T extends NRadioValue = NRadioValue> {
  value: T;
  label: string;
  disabled?: boolean;
}

const RADIO_GROUP_IDS = new InjectionToken('Neural radio group IDs', {
  providedIn: 'root',
  factory: () => ({ next: 0 }),
});

/** Set of options of which one can be selected. Works with Angular forms. */
@Component({
  selector: 'n-radio-group',
  standalone: true,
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
    <fieldset class="n-radio-group" [disabled]="isDisabled()">
      <legend class="n-radio-group__legend">{{ label() }}</legend>
      <div class="n-radio-group__options">
        @for (option of options(); track option.value) {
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
              (change)="selectOption(option)"
            />
            <span>{{ option.label }}</span>
          </label>
        }
      </div>
    </fieldset>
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

    .n-radio-group__option {
      display: inline-flex;
      align-items: baseline;
      gap: var(--n-space-2, 8px);
      cursor: pointer;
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
  /** Typed choices supporting per-option disabled flag. */
  readonly options = input.required<readonly NRadioOption<T>[]>();
  /** Selected option value. */
  readonly value = input<T | null>(null);
  /** Disables the entire radio group. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Emitted with the value of the option that the user selects. */
  readonly valueChange = output<T>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly disabledByForm = signal(false);
  protected readonly groupName = `n-radio-${inject(APP_ID)}-${++inject(RADIO_GROUP_IDS).next}`;
  protected readonly selectedValue = linkedSignal(() => this.value());
  protected readonly isDisabled = computed(
    () => this.disabled() || this.disabledByForm(),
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

  protected selectOption(option: NRadioOption<T>): void {
    if (
      this.isDisabled() ||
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
