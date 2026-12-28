import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  LOCALE_ID,
  numberAttribute,
  output,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError } from '../forms/field-error.js';
import { injectFieldId, NRequiredMark } from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import type { NInputNumberSize } from './input-number.types.js';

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
      [class.n-number--invalid]="!!fieldError()"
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
          [disabled]="isLocked() || atMin()"
          (click)="step(-1)"
        >
          &#8722;
        </button>

        <input
          #nativeInput
          class="n-number__input"
          [id]="inputId"
          type="text"
          autocomplete="off"
          [attr.inputmode]="hasDecimals() ? 'decimal' : 'numeric'"
          [value]="displayText()"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [required]="required()"
          [attr.aria-label]="label() ? null : ariaLabel()"
          [attr.aria-invalid]="fieldError() ? 'true' : null"
          [attr.aria-describedby]="descriptionId()"
          [attr.aria-valuenow]="currentValue()"
          [attr.aria-valuemin]="min() ?? null"
          [attr.aria-valuemax]="max() ?? null"
          role="spinbutton"
          (input)="handleInput($event)"
          (keydown)="handleKeydown($event)"
        />

        <button
          type="button"
          class="n-number__btn"
          [attr.aria-label]="t.increase"
          [disabled]="isLocked() || atMax()"
          (click)="step(1)"
        >
          +
        </button>
      </div>

      @if (fieldError()) {
        <p class="n-number__message n-number__message--error" [id]="messageId">
          {{ fieldError() }}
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
        background: var(--n-field-bg);
        transition:
          border-color var(--n-transition-fast),
          box-shadow var(--n-transition-fast);
      }

      .n-number__wrap:focus-within {
        border-color: var(--n-field-border-focus);
        box-shadow: var(--n-focus-ring);
      }

      .n-number--sm .n-number__wrap {
        height: max(34px, var(--n-touch-target, 0px));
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
        background: rgb(var(--n-ink) / 0.05);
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
          background: rgb(var(--n-ink) / 0.1);
          color: var(--n-text-1);
        }
      }

      .n-number__btn:disabled {
        cursor: not-allowed;
        opacity: 0.45;
      }

      /* A number keeps its sign before it in every language. */
      .n-number__input {
        direction: ltr;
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
  readonly inputId = injectFieldId('input-number');
  readonly messageId = `${this.inputId}-message`;

  /** Visible label. */
  readonly label = input<string | undefined>(undefined);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Accessible name when there is no visible `label`. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Current numeric value. */
  readonly value = input(0, { transform: numberAttribute });
  /** Lowest value allowed. */
  readonly min = input<number | null | undefined>(null);
  /** Highest value allowed. */
  readonly max = input<number | null | undefined>(null);
  /** Increment/decrement step. */
  readonly stepValue = input(1, { transform: numberAttribute });
  /** Control height density. */
  readonly size = input<NInputNumberSize>('md');
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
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
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );
  private readonly standaloneValue = linkedSignal(() => this.value());
  protected readonly currentValue = computed(() => {
    const formValue = this.formValue();
    return formValue === undefined ? this.standaloneValue() : formValue;
  });

  /** Text that the user is writing, such as "-" or "1.", until the field shows the value again. */
  private readonly draft = linkedSignal<number, string | null>({
    source: () => this.value(),
    computation: (value, previous) =>
      previous && value === this.lastCommitted ? previous.value : null,
  });
  private lastCommitted: number | undefined;
  /** Number out of range that could still enter it with more digits. */
  private pending: number | null = null;
  private readonly decimalSeparator =
    new Intl.NumberFormat(inject(LOCALE_ID))
      .formatToParts(1.5)
      .find((part) => part.type === 'decimal')?.value ?? '.';
  protected readonly displayText = computed(
    () => this.draft() ?? this.formatValue(this.currentValue()),
  );
  protected readonly hasDecimals = computed(
    () => !Number.isInteger(this.stepValue()),
  );

  readonly atMin = computed(() => {
    const min = this.min();
    const value = this.currentValue();
    return min != null && value !== null && value <= min;
  });
  readonly atMax = computed(() => {
    const max = this.max();
    const value = this.currentValue();
    return max != null && value !== null && value >= max;
  });

  writeValue(value: unknown): void {
    const nextValue =
      typeof value === 'number' && Number.isFinite(value) ? value : null;
    this.formValue.set(nextValue);
    this.showValue();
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
    if (event.target === this.nativeInput()?.nativeElement) {
      this.finishEditing();
    }
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.onTouched();
    }
  }

  descriptionId(): string | null {
    return this.fieldError() || this.hint() ? this.messageId : null;
  }

  step(direction: 1 | -1): void {
    if (this.isLocked()) {
      return;
    }

    this.moveBy(direction);
  }

  protected handleKeydown(event: KeyboardEvent): void {
    if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey) {
      return;
    }
    if (event.key === 'Enter') {
      this.finishEditing();
      return;
    }
    const steps = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[
      event.key
    ];
    if (steps) {
      event.preventDefault();
      this.moveBy(steps);
    }
  }

  handleInput(event: Event): void {
    if (this.isLocked()) {
      return;
    }
    const raw = (event.target as HTMLInputElement | null)?.value ?? '';
    this.draft.set(raw);
    this.pending = null;
    const isEmpty = raw.trim() === '';
    if (isEmpty && this.formValue() !== undefined) {
      this.formValue.set(null);
      this.onChange(null);
      return;
    }
    const parsed = isEmpty ? 0 : this.parse(raw);
    if (Number.isNaN(parsed)) {
      return;
    }

    if (this.canStillEnterRange(raw, parsed)) {
      this.pending = parsed;
      return;
    }
    this.commit(parsed);
  }

  private parse(raw: string): number {
    let text = raw.replace(/[^0-9.,-]/g, '');
    if (this.decimalSeparator === ',') {
      // A single dot is also a decimal separator: numeric keypads type it.
      text = text.includes(',')
        ? text.replaceAll('.', '').replace(',', '.')
        : text;
    } else {
      text = text.replaceAll(',', '');
    }
    return text ? Number(text) : NaN;
  }

  /** With a minimum of 10, the 1 of 15 is not a mistake yet. */
  private canStillEnterRange(raw: string, value: number): boolean {
    const min = this.min();
    const max = this.max();
    const isNegative = raw.trim().startsWith('-');
    return isNegative
      ? max != null && value > max
      : min != null && value < min;
  }

  /** Applies what the user wrote and shows the resulting value. */
  private finishEditing(): void {
    if (this.pending !== null) {
      this.commit(this.pending);
    }
    this.showValue();
  }

  private moveBy(steps: number): void {
    if (this.isLocked()) {
      return;
    }
    const current = this.pending ?? this.currentValue() ?? 0;
    const next = current + steps * this.stepValue();
    // Without rounding, 0.1 + 0.2 is 0.30000000000000004.
    this.commit(Number.isInteger(next) ? next : Number(next.toPrecision(15)));
    this.showValue();
  }

  /** Shows the current value in place of the text that the user was writing. */
  private showValue(): void {
    this.pending = null;
    this.draft.set(null);
    const input = this.nativeInput();
    if (input) {
      this.renderer.setProperty(
        input.nativeElement,
        'value',
        this.displayText(),
      );
    }
  }

  private formatValue(value: number | null): string {
    return value === null
      ? ''
      : String(value).replace('.', this.decimalSeparator);
  }

  private commit(next: number): void {
    const min = this.min();
    const max = this.max();
    // Zero without sign: `-0` is a step towards `-0.5`.
    let clamped = next === 0 ? 0 : next;

    if (min != null) {
      clamped = Math.max(min, clamped);
    }

    if (max != null) {
      clamped = Math.min(max, clamped);
    }

    if (this.formValue() !== undefined) {
      if (!Number.isFinite(clamped)) {
        return;
      }
      this.formValue.set(clamped);
      this.onChange(clamped);
    } else {
      this.standaloneValue.set(clamped);
    }
    this.lastCommitted = clamped;
    if (clamped !== next) {
      this.showValue();
    }
    this.valueChange.emit(clamped);
  }
}
