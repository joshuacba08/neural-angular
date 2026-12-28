import {
  booleanAttribute,
  Component,
  computed,
  forwardRef,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { delegateFieldFocus } from '../forms/field-error.js';
import { NIcon } from '../icon/icon.component.js';
import { NRippleDirective } from '../ripple/ripple.directive.js';

/**
 * Button that stays pressed until it is pressed again. Works with Angular
 * forms.
 */
@Component({
  selector: 'n-toggle-button',
  standalone: true,
  imports: [NIcon, NRippleDirective],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NToggleButton),
      multi: true,
    },
  ],
  template: `
    <button
      type="button"
      nRipple
      [class]="isChecked() ? 'nn-btn nn-btn-gm' : 'nn-btn nn-btn-f'"
      [attr.aria-pressed]="isChecked()"
      [attr.aria-label]="ariaLabel()"
      [disabled]="isDisabled()"
      [attr.aria-disabled]="readonly() ? 'true' : null"
      (click)="toggle()"
      (blur)="onTouched()"
    >
      @let iconName = isChecked() ? onIcon() : offIcon();
      @if (iconName) {
        <n-icon [name]="iconName" size="sm" class="nn-btn-ico" />
      }
      @if (isChecked() ? onLabel() : offLabel(); as text) {
        <span>{{ text }}</span>
      }
    </button>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        box-sizing: border-box;
      }

      .nn-btn {
        height: 40px;
        padding: 0 16px;
        border-radius: var(--n-radius-full, 9999px);
        font-family: var(--n-font-body);
        font-size: 13px;
        font-weight: 500;
        line-height: normal;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        border: 1px solid transparent;
        background-origin: border-box;
        transition: all 200ms;
        box-sizing: border-box;
        outline: none;
        min-height: var(--n-touch-target, auto);
      }

      .nn-btn-gm {
        background: var(
          --n-gradient-primary-secondary,
          linear-gradient(135deg, #4285f4 0%, #7b5cf6 100%)
        );
        color: #fff;
        box-shadow: 0 4px 14px color-mix(in srgb, var(--n-color-primary) 40%, transparent);
      }

      @media (hover: hover) {
        .nn-btn-gm:hover:not(:disabled) {
          transform: scale(1.03);
        }
      }

      .nn-btn-f {
        background: var(--n-surface-3);
        border-color: var(--n-border-2);
        color: var(--n-text-2);
      }

      @media (hover: hover) {
        .nn-btn-f:hover:not(:disabled) {
          background: var(--n-surface-4);
          color: var(--n-text-1);
        }
      }

      .nn-btn-ico {
        flex-shrink: 0;
      }

      .nn-btn:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: 2px;
      }

      .nn-btn:disabled {
        opacity: 0.58;
        cursor: not-allowed;
      }
    `,
  ],
})
export class NToggleButton implements ControlValueAccessor {
  /** Text while pressed. */
  readonly onLabel = input<string>('');
  /** Text while not pressed. */
  readonly offLabel = input<string>('');
  /** Icon name while pressed. */
  readonly onIcon = input<string | undefined>(undefined);
  /** Icon name while not pressed. */
  readonly offIcon = input<string | undefined>(undefined);
  /** Accessible name of a button with only an icon. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });

  /** Pressed state. */
  readonly checked = model<boolean>(false);
  /** Emits the next boolean state. */
  readonly change = output<boolean>();

  private readonly formChecked = signal<boolean | undefined>(undefined);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );
  protected readonly isChecked = computed(
    () => this.formChecked() ?? this.checked(),
  );
  private onChange: (checked: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    delegateFieldFocus();
  }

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
    if (this.isLocked()) {
      return;
    }

    const checked = !this.isChecked();
    if (this.formChecked() !== undefined) {
      this.formChecked.set(checked);
      this.onChange(checked);
    }
    this.checked.set(checked);
    this.change.emit(checked);
  }
}
