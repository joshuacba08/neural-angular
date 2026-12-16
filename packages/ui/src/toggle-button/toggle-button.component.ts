import {
  Component,
  computed,
  forwardRef,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { NIcon } from '../icon/icon.component.js';

/**
 * Button that stays pressed until it is pressed again. Works with Angular
 * forms.
 */
@Component({
  selector: 'n-toggle-button',
  standalone: true,
  imports: [NIcon],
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
      [class]="isChecked() ? 'nn-btn nn-btn-gm' : 'nn-btn nn-btn-f'"
      [attr.aria-pressed]="isChecked()"
      [disabled]="formDisabled()"
      (click)="toggle()"
      (blur)="onTouched()"
    >
      @let iconName = isChecked() ? onIcon() : offIcon();
      @if (iconName) {
        <n-icon [name]="iconName" size="sm" class="nn-btn-ico" />
      }
      <span>{{ isChecked() ? onLabel() : offLabel() }}</span>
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
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        border: none;
        transition: all 200ms;
        box-sizing: border-box;
        outline: none;
      }

      .nn-btn-gm {
        background: var(
          --n-gradient-primary-secondary,
          linear-gradient(135deg, #4285f4 0%, #7b5cf6 100%)
        );
        color: #fff;
        box-shadow: 0 4px 14px rgba(66, 133, 244, 0.4);
      }

      .nn-btn-gm:hover:not(:disabled) {
        transform: scale(1.03);
      }

      .nn-btn-f {
        background: var(--n-surface-3);
        border: 1px solid var(--n-border-2);
        color: var(--n-text-2);
      }

      .nn-btn-f:hover:not(:disabled) {
        background: var(--n-surface-4);
        color: var(--n-text-1);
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

  /** Pressed state. */
  readonly checked = model<boolean>(false);
  /** Emits the next boolean state. */
  readonly change = output<boolean>();

  private readonly formChecked = signal<boolean | undefined>(undefined);
  protected readonly formDisabled = signal(false);
  protected readonly isChecked = computed(
    () => this.formChecked() ?? this.checked(),
  );
  private onChange: (checked: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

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
    if (this.formDisabled()) {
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
