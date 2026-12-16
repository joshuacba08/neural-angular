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

import {
  injectFieldId,
  NFieldMessage,
  NRequiredMark,
} from '../forms/field-parts.js';

/** Turns a setting on or off. Works with Angular forms. */
@Component({
  selector: 'n-switch',
  standalone: true,
  imports: [NFieldMessage, NRequiredMark],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NSwitch),
      multi: true,
    },
  ],
  host: { '[class.n-switch-host--labelled]': '!!label()' },
  template: `
    <button
      type="button"
      class="n-switch"
      [id]="switchId"
      [class.n-switch--invalid]="!!error()"
      [class.n-switch--checked]="isChecked()"
      [class.n-switch--disabled]="isDisabled()"
      [disabled]="isDisabled()"
      [attr.aria-checked]="isChecked()"
      [attr.aria-label]="label() ? null : ariaLabel() || null"
      [attr.aria-labelledby]="label() ? null : ariaLabelledby() || null"
      [attr.aria-required]="required() ? 'true' : null"
      [attr.aria-invalid]="error() ? 'true' : null"
      [attr.aria-describedby]="descriptionId()"
      role="switch"
      (click)="toggle()"
      (blur)="onTouched()"
    >
      <span class="n-switch__handle"></span>
    </button>
    @if (label()) {
      <label
        class="n-switch__label"
        [class.n-switch__label--disabled]="isDisabled()"
        [for]="switchId"
        >{{ label() }}
        @if (required()) {
          <n-required-mark />
        }
      </label>
    }
    @if (descriptionId(); as id) {
      <n-field-message [id]="id" [hint]="hint()" [error]="error()" />
    }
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

      /* Larger touch area that does not change the layout. */
      .n-switch::after {
        content: '';
        position: absolute;
        inset: min(0px, calc((100% - var(--n-touch-target, 0px)) / 2));
      }

      @media (hover: hover) {
        .n-switch:hover:not(:disabled) {
          background: rgb(var(--n-ink) / 0.15);
        }
      }

      .n-switch:focus-visible {
        box-shadow: var(--n-focus-ring);
      }

      .n-switch--checked {
        background: var(--n-color-primary, #4285f4);
      }

      @media (hover: hover) {
        .n-switch--checked:hover:not(:disabled) {
          background: var(--n-color-primary-hover, #5a95f5);
        }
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

      .n-switch--invalid:not(:focus-visible) {
        box-shadow:
          0 0 0 2px var(--n-surface-1),
          0 0 0 4px var(--n-color-danger);
      }

      :host(.n-switch-host--labelled) {
        display: inline-grid;
        grid-template-columns: auto 1fr;
        column-gap: var(--n-space-2);
        align-items: center;
      }

      :host(.n-switch-host--labelled) n-field-message {
        grid-column: 1 / -1;
      }

      .n-switch__label {
        color: var(--n-text-1);
        font-size: var(--n-font-size-14);
        cursor: pointer;
      }

      .n-switch__label--disabled {
        color: var(--n-text-2);
        cursor: not-allowed;
      }
    `,
  ],
})
export class NSwitch implements ControlValueAccessor {
  /** Visible label next to the switch. Clicking it also toggles the switch. */
  readonly label = input<string | undefined>(undefined);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  /** Active on/off toggle state. */
  readonly checked = input(false, { transform: booleanAttribute });
  /** Prevents toggling. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Validation stays in your form. */
  readonly required = input(false, { transform: booleanAttribute });

  /**
   * Accessible name. Not needed with `label` or when the switch is inside a
   * `<label>`.
   */
  readonly ariaLabel = input('');
  /** ID of the element that names the switch. */
  readonly ariaLabelledby = input('');

  /** Emitted with the new state when the user toggles the switch. */
  readonly checkedChange = output<boolean>();

  protected readonly switchId = injectFieldId('switch');
  private readonly messageId = `${this.switchId}-message`;
  protected readonly descriptionId = computed(() =>
    this.error() || this.hint() ? this.messageId : null,
  );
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
