import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import {
  injectFieldId,
  NFieldMessage,
  NRequiredMark,
} from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';

/** Picks a color from swatches or a hex code. Works with Angular forms. */
@Component({
  selector: 'n-color-picker',
  standalone: true,
  imports: [NFieldMessage, NRequiredMark],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NColorPicker),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    <div
      class="n-color-picker"
      [class.n-color-picker--invalid]="!!error()"
      role="group"
      [attr.aria-disabled]="isDisabled() ? 'true' : null"
      [attr.aria-labelledby]="labelId"
      [attr.aria-describedby]="descriptionId()"
    >
      <div class="n-color-picker__title" [id]="labelId">
        {{ label() }}
        @if (required()) {
          <n-required-mark spoken />
        }
      </div>

      <!-- Grid of Swatches -->
      <div class="n-color-picker__grid">
        @for (color of swatches; track color) {
          @let isSel = isSelected(color);
          <button
            type="button"
            class="cp-sw"
            [class.sel]="isSel"
            [style.background]="color"
            [attr.aria-label]="color"
            [attr.aria-pressed]="isSel"
            [disabled]="isDisabled()"
            (click)="selectColor(color)"
          ></button>
        }
      </div>

      <!-- Hex Input Group -->
      <div class="n-color-picker__input-group">
        <span class="n-color-picker__addon">#</span>
        <input
          #hexInput
          type="text"
          [value]="displayHex()"
          [attr.aria-label]="t.hexColor"
          [attr.aria-invalid]="error() ? 'true' : null"
          [disabled]="isDisabled()"
          (input)="onHexInput(hexInput.value)"
          (change)="$event.stopPropagation()"
          maxlength="6"
          class="n-color-picker__input"
        />
      </div>

      <!-- Color Preview -->
      <div
        class="n-color-picker__preview"
        [style.background]="displayHex() ? '#' + displayHex() : null"
      ></div>
    </div>
    @if (descriptionId(); as id) {
      <n-field-message [id]="id" [hint]="hint()" [error]="error()" />
    }
  `,
  styles: [
    `
      :host {
        display: inline-block;
        min-width: 192px;
        box-sizing: border-box;
      }

      .n-color-picker {
        background:
          linear-gradient(var(--n-surface-2), var(--n-surface-2)) padding-box,
          var(--n-gradient-border-subtle, var(--n-gradient-border)) border-box;
        border: 1px solid transparent;
        border-radius: var(--n-radius-lg);
        padding: 16px;
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        box-shadow: var(--n-elevation-3, 0 8px 24px rgba(0, 0, 0, 0.62));
      }

      .n-color-picker__title {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--n-text-3);
        margin-bottom: 10px;
      }

      .n-color-picker__grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 5px;
        margin-bottom: 10px;
      }

      .cp-sw {
        width: 22px;
        height: 22px;
        border: 0;
        padding: 0;
        border-radius: 6px;
        cursor: pointer;
        transition: transform 0.15s;
        box-sizing: border-box;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      @media (hover: hover) {
        .cp-sw:hover:not(:disabled) {
          transform: scale(1.15);
        }
      }

      .cp-sw.sel {
        outline: 2px solid rgba(66, 133, 244, 0.7);
        outline-offset: 2px;
      }

      .cp-sw:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: 2px;
      }

      .cp-sw:disabled,
      .n-color-picker__input:disabled {
        opacity: 0.58;
        cursor: not-allowed;
      }

      .n-color-picker__input-group {
        display: flex;
        align-items: stretch;
      }

      .n-color-picker__addon {
        display: flex;
        align-items: center;
        padding: 0 10px;
        background: var(--n-surface-3);
        border: 1px solid var(--n-border-1);
        color: var(--n-text-3);
        font-family: var(--n-font-mono);
        font-size: 11px;
        flex-shrink: 0;
        white-space: nowrap;
        border-top-left-radius: var(--n-radius-md);
        border-bottom-left-radius: var(--n-radius-md);
      }

      .n-color-picker__input {
        flex: 1;
        min-width: 0;
        border: 1px solid var(--n-field-border);
        border-left: 0;
        border-top-right-radius: var(--n-radius-md);
        border-bottom-right-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font-family: var(--n-font-mono);
        font-size: 13px;
        letter-spacing: 0.04em;
        outline: none;
        height: 32px;
        padding: 0 8px;
        box-sizing: border-box;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-color-picker__input:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .n-color-picker__input:focus-visible {
        border-color: var(--n-field-border-focus);
      }

      .n-color-picker__preview {
        margin-top: 9px;
        height: 28px;
        border-radius: 8px;
        transition: background 0.2s;
        box-sizing: border-box;
        border: 1px solid var(--n-border-1);
      }

      .n-color-picker--invalid {
        border-color: var(--n-color-danger);
      }
    `,
  ],
})
export class NColorPicker implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  /** Title of the panel. */
  readonly label = input(this.t.colorPicker);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Validation stays in your form. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Color as a 6-digit hex code, without the `#`. */
  readonly value = model<string>('4285F4');
  /** Emits the sanitized hex value on swatch click or hex typing. */
  readonly change = output<string>();

  private readonly fieldId = injectFieldId('color-picker');
  protected readonly labelId = `${this.fieldId}-label`;
  private readonly messageId = `${this.fieldId}-message`;
  protected readonly descriptionId = computed(() =>
    this.error() || this.hint() ? this.messageId : null,
  );
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly hexInput =
    viewChild<ElementRef<HTMLInputElement>>('hexInput');
  private readonly formValue = signal<string | undefined>(undefined);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly displayHex = computed(
    () => this.formValue() ?? (this.value() || '4285F4'),
  );
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  readonly swatches = [
    '#EA4335',
    '#FBBC05',
    '#34A853',
    '#4285F4',
    '#7B5CF6',
    '#D946EF',
    '#F43F5E',
    '#06B6D4',
    '#F97316',
    '#10B981',
    '#FFFFFF',
    '#888888',
    '#222222',
    '#000000',
  ];

  writeValue(value: unknown): void {
    const hex = typeof value === 'string' ? this.cleanHex(value) : '';
    this.formValue.set(hex);
    this.writeInput(hex);
  }

  registerOnChange(onChange: (value: string) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  protected handleFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.onTouched();
    }
  }

  selectColor(hex: string): void {
    if (!this.isDisabled()) {
      this.commit(hex.replace('#', ''));
    }
  }

  onHexInput(val: string): void {
    if (this.isDisabled()) {
      return;
    }
    const cleaned = this.cleanHex(val);
    if (this.formValue() !== undefined && cleaned !== val) {
      this.writeInput(cleaned);
    }
    this.commit(cleaned);
  }

  isSelected(color: string): boolean {
    const rawColor = color.replace('#', '').toLowerCase();
    const rawVal = (this.formValue() ?? this.value() ?? '').toLowerCase();
    return rawColor === rawVal;
  }

  private cleanHex(value: string): string {
    return value.replace(/[^0-9a-fA-F]/g, '').substring(0, 6);
  }

  private commit(value: string): void {
    if (this.formValue() !== undefined) {
      this.formValue.set(value);
      this.onChange(value);
    }
    this.value.set(value);
    this.change.emit(value);
  }

  private writeInput(value: string): void {
    const input = this.hexInput();
    if (input) {
      this.renderer.setProperty(input.nativeElement, 'value', value);
    }
  }
}
