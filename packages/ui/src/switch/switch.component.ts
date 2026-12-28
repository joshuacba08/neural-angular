import {
  booleanAttribute,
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
      [class.n-switch--invalid]="!!fieldError()"
      [class.n-switch--checked]="isChecked()"
      [class.n-switch--disabled]="isDisabled()"
      [disabled]="isDisabled()"
      [attr.aria-readonly]="readonly() ? 'true' : null"
      [attr.aria-checked]="isChecked()"
      [attr.aria-label]="label() ? null : ariaLabel() || null"
      [attr.aria-labelledby]="label() ? null : ariaLabelledby() || null"
      [attr.aria-required]="required() ? 'true' : null"
      [attr.aria-invalid]="fieldError() ? 'true' : null"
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
      <n-field-message [id]="id" [hint]="hint()" [error]="fieldError()" />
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
        background: rgb(var(--n-ink) / 0.32);
        transition: background var(--n-transition-effects-fast, var(--n-transition-fast, 200ms));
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
          background: rgb(var(--n-ink) / 0.4);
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
        inset-inline-start: 3px;
        transition:
          transform var(--n-transition-spatial-fast, var(--n-transition-fast, 200ms)),
          width var(--n-transition-spatial-fast, var(--n-transition-fast, 200ms));
        display: block;
      }

      .n-switch:active:not(:disabled) .n-switch__handle {
        width: 17px;
      }

      .n-switch--checked .n-switch__handle {
        transform: translateX(calc(16px * var(--n-dir, 1)));
      }

      .n-switch--checked:active:not(:disabled) .n-switch__handle {
        transform: translateX(calc(13px * var(--n-dir, 1)));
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

      @media (forced-colors: active) {
        .n-switch {
          outline-offset: 2px;
          background: Canvas;
        }

        /* Over the switch, so the handle does not move. */
        .n-switch::before {
          content: '';
          position: absolute;
          inset: 0;
          border: 1px solid ButtonBorder;
          border-radius: inherit;
        }

        .n-switch__handle {
          background: ButtonText;
        }

        .n-switch--checked,
        .n-switch--checked:hover:not(:disabled) {
          background: Highlight;
        }

        .n-switch--checked .n-switch__handle {
          background: HighlightText;
        }

        .n-switch--disabled .n-switch__handle {
          background: GrayText;
        }

        .n-switch--disabled.n-switch--checked .n-switch__handle {
          background: Canvas;
        }

        .n-switch--disabled.n-switch--checked {
          background: GrayText;
        }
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
  protected readonly fieldError = injectFieldError(this.error);
  /** Active on/off toggle state. */
  readonly checked = input(false, { transform: booleanAttribute });
  /** Prevents toggling. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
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
    this.fieldError() || this.hint() ? this.messageId : null,
  );
  private readonly formDisabled = signal(false);
  private onChange: (checked: boolean) => void = () => {};
  protected onTouched: () => void = () => {};
  protected readonly isChecked = linkedSignal(() => this.checked());
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );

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
    this.formDisabled.set(disabled);
  }

  toggle(): void {
    if (this.isLocked()) {
      return;
    }

    const checked = !this.isChecked();
    this.isChecked.set(checked);
    this.onChange(checked);
    this.checkedChange.emit(checked);
  }
}
