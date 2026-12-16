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

/** Checkbox with a visible label. Works with Angular forms. */
@Component({
  selector: 'n-checkbox',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NCheckbox),
      multi: true,
    },
  ],
  template: `
    <label class="n-checkbox" [class.n-checkbox--disabled]="isDisabled()">
      <input
        type="checkbox"
        class="n-checkbox__input"
        [checked]="isChecked()"
        [defaultChecked]="isChecked()"
        [disabled]="isDisabled()"
        (change)="handleChange($event)"
        (blur)="onTouched()"
      />
      <span>{{ label() }}</span>
    </label>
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
  /** Initial checked state when used standalone. */
  readonly checked = input(false, { transform: booleanAttribute });
  /** Disables interaction and applies muted styling. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Emits updated boolean value on toggle. */
  readonly checkedChange = output<boolean>();

  private readonly disabledByForm = signal(false);
  protected readonly isChecked = linkedSignal(() => this.checked());
  protected readonly isDisabled = computed(
    () => this.disabled() || this.disabledByForm(),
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

  protected handleChange(event: Event): void {
    if (this.isDisabled()) {
      return;
    }
    const checked = (event.target as HTMLInputElement).checked;
    this.isChecked.set(checked);
    this.onChange(checked);
    this.checkedChange.emit(checked);
  }
}
