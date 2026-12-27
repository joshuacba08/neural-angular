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

import { injectFieldError } from '../forms/field-error.js';
import {
  injectFieldId,
  NFieldMessage,
  NRequiredMark,
} from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';

const DEFAULT_SWATCHES: readonly string[] = [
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
      [class.n-color-picker--invalid]="!!fieldError()"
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
        @for (color of swatches(); track color) {
          @let isSel = isSelected(color);
          <button
            type="button"
            class="cp-sw"
            [class.sel]="isSel"
            [style.background]="color"
            [attr.aria-label]="color"
            [attr.aria-pressed]="isSel"
            [disabled]="isLocked()"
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
          [attr.aria-invalid]="fieldError() ? 'true' : null"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          (input)="onHexInput(hexInput.value)"
          (change)="$event.stopPropagation()"
          (blur)="expandShortHex()"
          maxlength="7"
          autocomplete="off"
          spellcheck="false"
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
      <n-field-message [id]="id" [hint]="hint()" [error]="fieldError()" />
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
        font-size: var(--n-font-size-11);
        font-weight: 700;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--n-text-2);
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
        /* Keeps the edge of the swatches with the color of the panel. */
        box-shadow: inset 0 0 0 1px rgb(var(--n-ink) / 0.14);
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
        outline: 2px solid color-mix(in srgb, var(--n-color-primary) 70%, transparent);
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

      /* A hex code reads from left to right in every language. */
      .n-color-picker__input-group {
        direction: ltr;
        display: flex;
        align-items: stretch;
      }

      .n-color-picker__addon {
        display: flex;
        align-items: center;
        padding: 0 10px;
        background: var(--n-surface-3);
        border: 1px solid var(--n-field-border);
        color: var(--n-text-2);
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-13);
        flex-shrink: 0;
        white-space: nowrap;
        border-start-start-radius: var(--n-radius-md);
        border-end-start-radius: var(--n-radius-md);
      }

      .n-color-picker__input {
        flex: 1;
        min-width: 0;
        border: 1px solid var(--n-field-border);
        /* Shares the border with the addon. */
        margin-inline-start: -1px;
        border-radius: 0;
        border-start-end-radius: var(--n-radius-md);
        border-end-end-radius: var(--n-radius-md);
        background: var(--n-field-bg);
        color: var(--n-text-1);
        font-family: var(--n-font-mono);
        font-size: 13px;
        letter-spacing: 0.04em;
        outline: none;
        height: max(34px, var(--n-touch-target, 0px));
        padding: 0 8px;
        box-sizing: border-box;
        transition:
          background var(--n-transition-fast),
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-color-picker__input:hover:not(:disabled) {
          background: var(--n-field-bg-hover);
          border-color: var(--n-field-border-hover);
        }
      }

      .n-color-picker__input:focus-visible {
        position: relative;
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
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

      @media (forced-colors: active) {
        /* The colors are the content. */
        .cp-sw,
        .n-color-picker__preview {
          forced-color-adjust: none;
        }

        .cp-sw {
          border: 1px solid CanvasText;
        }

        .cp-sw.sel {
          outline-color: CanvasText;
        }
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
  protected readonly fieldError = injectFieldError(this.error);
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Validation stays in your form. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Colors that the user can pick with one press, as hex codes with `#`. */
  readonly swatches = input<readonly string[]>(DEFAULT_SWATCHES);
  /** Color as a 6-digit hex code, without the `#`. */
  readonly value = model<string>('4285F4');
  /** Emits the sanitized hex value on swatch click or hex typing. */
  readonly change = output<string>();

  private readonly fieldId = injectFieldId('color-picker');
  protected readonly labelId = `${this.fieldId}-label`;
  private readonly messageId = `${this.fieldId}-message`;
  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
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
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );
  protected readonly displayHex = computed(
    () => this.formValue() ?? this.cleanHex(this.value() ?? ''),
  );
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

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
    if (!this.isLocked()) {
      this.commit(hex.replace('#', ''));
    }
  }

  onHexInput(val: string): void {
    if (this.isLocked()) {
      return;
    }
    const cleaned = this.cleanHex(val);
    if (cleaned !== val) {
      this.writeInput(cleaned);
    }
    this.commit(cleaned);
  }

  /** Turns the CSS shorthand `08F` into `0088FF`. */
  protected expandShortHex(): void {
    const hex = this.displayHex();
    if (hex.length === 3 && !this.isLocked()) {
      this.commit(hex.replace(/./g, '$&$&'));
    }
  }

  isSelected(color: string): boolean {
    return (
      this.cleanHex(color).toLowerCase() === this.displayHex().toLowerCase()
    );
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
