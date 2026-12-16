import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { NRequiredMark } from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import type { NInputNumberSize } from './input-number.types.js';

let nextInputNumberId = 0;

/**
 * Number field with buttons to increase and decrease. Works with Angular forms.
 */
@Component({
  selector: 'n-input-number',
  standalone: true,
  imports: [NRequiredMark],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NInputNumber),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    <div
      class="n-number"
      [class.n-number--sm]="size() === 'sm'"
      [class.n-number--md]="size() === 'md'"
      [class.n-number--lg]="size() === 'lg'"
      [class.n-number--invalid]="!!error()"
      [class.n-number--disabled]="isDisabled()"
    >
      @if (label()) {
        <label class="n-number__label" [for]="inputId"
          >{{ label() }}
          @if (required()) {
            <n-required-mark />
          }
        </label>
      }

      <div class="n-number__wrap">
        <button
          type="button"
          class="n-number__btn"
          [attr.aria-label]="t.decrease"
          [disabled]="isDisabled() || atMin()"
          (click)="step(-1)"
        >
          &#8722;
        </button>

        <input
          #nativeInput
          class="n-number__input"
          [id]="inputId"
          type="text"
          inputmode="numeric"
          [value]="currentValue() ?? ''"
          [disabled]="isDisabled()"
          [required]="required()"
          [attr.aria-invalid]="error() ? 'true' : null"
          [attr.aria-describedby]="descriptionId()"
          [attr.aria-valuenow]="currentValue()"
          [attr.aria-valuemin]="min() ?? null"
          [attr.aria-valuemax]="max() ?? null"
          role="spinbutton"
          (input)="handleInput($event)"
        />

        <button
          type="button"
          class="n-number__btn"
          [attr.aria-label]="t.increase"
          [disabled]="isDisabled() || atMax()"
          (click)="step(1)"
        >
          +
        </button>
      </div>

      @if (error()) {
        <p class="n-number__message n-number__message--error" [id]="messageId">
          {{ error() }}
        </p>
      } @else if (hint()) {
        <p class="n-number__message" [id]="messageId">{{ hint() }}</p>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-number {
        display: grid;
        gap: var(--n-space-2);
      }

      .n-number__label {
        color: var(--n-text-1);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-number__wrap {
        display: flex;
        align-items: stretch;
        overflow: hidden;
        border: 1px solid var(--n-field-border);
        border-radius: var(--n-radius-md);
        background: var(--n-surface-2);
        transition:
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      .n-number__wrap:focus-within {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-number--sm .n-number__wrap {
        height: 36px;
      }

      .n-number--md .n-number__wrap {
        height: 44px;
      }

      .n-number--lg .n-number__wrap {
        height: 50px;
      }

      .n-number__btn {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        width: 42px;
        border: 0;
        background: var(--n-surface-3);
        color: var(--n-text-2);
        font-family: var(--n-font-body);
        font-size: var(--n-font-size-18);
        font-weight: var(--n-font-weight-light);
        line-height: 1;
        cursor: pointer;
        transition:
          background var(--n-transition-fast),
          color var(--n-transition-fast),
          opacity var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-number__btn:hover:not(:disabled) {
          background: var(--n-surface-4);
          color: var(--n-text-1);
        }
      }

      .n-number__btn:disabled {
        cursor: not-allowed;
        opacity: 0.45;
      }

      .n-number__input {
        flex: 1;
        min-width: 0;
        border: 0;
        background: transparent;
        color: var(--n-text-1);
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-14);
        text-align: center;
        outline: none;
      }

      .n-number--invalid .n-number__wrap {
        border-color: var(--n-color-danger);
        box-shadow: 0 0 0 3px var(--n-color-danger-alpha-10);
      }

      .n-number--disabled > :not(.n-number__message) {
        opacity: 0.58;
      }

      .n-number__message {
        margin: 0;
        color: var(--n-text-2);
        font-size: var(--n-font-size-12);
        line-height: 1.5;
      }

      .n-number__message--error {
        color: var(--n-color-danger);
      }
    `,
  ],
})
export class NInputNumber implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  readonly inputId = `n-input-number-${++nextInputNumberId}`;
  readonly messageId = `${this.inputId}-message`;

  /** Visible label. */
  readonly label = input<string | undefined>(undefined);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  /** Current numeric value. */
  readonly value = input(0, { transform: numberAttribute });
  /** Lowest value allowed. */
  readonly min = input<number | null>(null);
  /** Highest value allowed. */
  readonly max = input<number | null>(null);
  /** Increment/decrement step. */
  readonly stepValue = input(1, { transform: numberAttribute });
  /** Control height density. */
  readonly size = input<NInputNumberSize>('md');
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Marks the field as required. Validation stays in your form. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Emitted with the new value when the user changes it. */
  readonly valueChange = output<number>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly nativeInput =
    viewChild<ElementRef<HTMLInputElement>>('nativeInput');
  private readonly formValue = signal<number | null | undefined>(undefined);
  private readonly formDisabled = signal(false);
  private onChange: (value: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly currentValue = computed(() => {
    const formValue = this.formValue();
    return formValue === undefined ? this.value() : formValue;
  });

  readonly atMin = computed(() => {
    const min = this.min();
    const value = this.currentValue();
    return min !== null && value !== null && value <= min;
  });
  readonly atMax = computed(() => {
    const max = this.max();
    const value = this.currentValue();
    return max !== null && value !== null && value >= max;
  });

  writeValue(value: unknown): void {
    const nextValue =
      typeof value === 'number' && Number.isFinite(value) ? value : null;
    this.formValue.set(nextValue);
    this.writeNativeValue(nextValue);
  }

  registerOnChange(onChange: (value: number | null) => void): void {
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

  descriptionId(): string | null {
    return this.error() || this.hint() ? this.messageId : null;
  }

  step(direction: 1 | -1): void {
    if (this.isDisabled()) {
      return;
    }

    this.commit((this.currentValue() ?? 0) + direction * this.stepValue());
  }

  handleInput(event: Event): void {
    if (this.isDisabled()) {
      return;
    }
    const raw = (event.target as HTMLInputElement | null)?.value ?? '';
    const numericText = raw.replace(/[^0-9.-]/g, '');
    if (this.formValue() !== undefined) {
      if (raw.trim() === '') {
        this.formValue.set(null);
        this.onChange(null);
        return;
      }
      if (!numericText) {
        return;
      }
    }
    const parsed = Number(numericText);

    if (Number.isNaN(parsed)) {
      return;
    }

    this.commit(parsed);
  }

  private commit(next: number): void {
    const min = this.min();
    const max = this.max();
    let clamped = next;

    if (min !== null) {
      clamped = Math.max(min, clamped);
    }

    if (max !== null) {
      clamped = Math.min(max, clamped);
    }

    if (this.formValue() !== undefined) {
      if (!Number.isFinite(clamped)) {
        return;
      }
      this.formValue.set(clamped);
      if (clamped !== next) {
        this.writeNativeValue(clamped);
      }
      this.onChange(clamped);
    }
    this.valueChange.emit(clamped);
  }

  private writeNativeValue(value: number | null): void {
    const input = this.nativeInput();
    if (input) {
      this.renderer.setProperty(input.nativeElement, 'value', value ?? '');
    }
  }
}
