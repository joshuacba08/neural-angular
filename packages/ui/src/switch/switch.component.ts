import {
  booleanAttribute,
  Component,
  computed,
  forwardRef,
  input,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/** Turns a setting on or off. Works with Angular forms. */
@Component({
  selector: 'n-switch',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NSwitch),
      multi: true,
    },
  ],
  template: `
    <button
      type="button"
      class="n-switch"
      [class.n-switch--checked]="isChecked()"
      [class.n-switch--disabled]="isDisabled()"
      [disabled]="isDisabled()"
      [attr.aria-checked]="isChecked()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-labelledby]="ariaLabelledby() || null"
      role="switch"
      (click)="toggle()"
      (blur)="onTouched()"
    >
      <span class="n-switch__handle"></span>
    </button>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        vertical-align: middle;
      }

      .n-switch {
        position: relative;
        width: 36px;
        height: 20px;
        border-radius: 99px;
        border: none;
        cursor: pointer;
        background: rgb(var(--n-ink) / 0.1);
        transition: background var(--n-transition-fast, 200ms);
        padding: 0;
        outline: none;
        box-sizing: border-box;
      }

      .n-switch:hover:not(:disabled) {
        background: rgb(var(--n-ink) / 0.15);
      }

      .n-switch:focus-visible {
        box-shadow: var(--n-focus-ring);
      }

      .n-switch--checked {
        background: var(--n-color-primary, #4285f4);
      }

      .n-switch--checked:hover:not(:disabled) {
        background: var(--n-color-primary-hover, #5a95f5);
      }

      .n-switch__handle {
        position: absolute;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #ffffff;
        top: 3px;
        left: 3px;
        transition: transform var(--n-transition-fast, 200ms)
          cubic-bezier(0.2, 0, 0, 1);
        display: block;
      }

      .n-switch--checked .n-switch__handle {
        transform: translateX(16px);
      }

      .n-switch--disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    `,
  ],
})
export class NSwitch implements ControlValueAccessor {
  /** Active on/off toggle state. */
  readonly checked = input(false, { transform: booleanAttribute });
  /** Prevents toggling. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Accessible name. Not needed when the switch is inside a `<label>`. */
  readonly ariaLabel = input('');
  /** ID of the element that names the switch. */
  readonly ariaLabelledby = input('');

  /** Emitted with the new state when the user toggles the switch. */
  readonly checkedChange = output<boolean>();

  private readonly formChecked = signal<boolean | undefined>(undefined);
  private readonly formDisabled = signal(false);
  private onChange: (checked: boolean) => void = () => {};
  protected onTouched: () => void = () => {};
  protected readonly isChecked = computed(
    () => this.formChecked() ?? this.checked(),
  );
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );

  writeValue(value: unknown): void {
    this.formChecked.set(value === true);
  }

  registerOnChange(onChange: (checked: boolean) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  toggle(): void {
    if (this.isDisabled()) {
      return;
    }

    const checked = !this.isChecked();
    if (this.formChecked() !== undefined) {
      this.formChecked.set(checked);
      this.onChange(checked);
    }
    this.checkedChange.emit(checked);
  }
}
