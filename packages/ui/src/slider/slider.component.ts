import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  output,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError, limitAttribute } from '../forms/field-error.js';
import { injectFieldId, NFieldMessage } from '../forms/field-parts.js';
import type { NSliderColor } from './slider.types.js';

/** Picks a number by dragging along a track. Works with Angular forms. */
@Component({
  selector: 'n-slider',
  standalone: true,
  imports: [NFieldMessage],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NSlider),
      multi: true,
    },
  ],
  template: `
    <div
      class="n-slider"
      [class.n-slider--disabled]="isDisabled()"
      [class.n-slider--invalid]="!!fieldError()"
      [attr.aria-disabled]="isDisabled() || null"
    >
      @if (label() || showValue()) {
        <div class="n-slider__header">
          @if (label()) {
            <label class="n-slider__label" [for]="inputId">{{ label() }}</label>
          }
          @if (showValue()) {
            <span class="n-slider__value"
              ><bdi dir="ltr">{{ currentValue() }}</bdi></span
            >
          }
        </div>
      }

      <input
        #nativeInput
        [id]="inputId"
        type="range"
        class="n-slider__input"
        [min]="min()"
        [max]="max()"
        [step]="step()"
        [value]="currentValue()"
        [disabled]="isDisabled()"
        [attr.aria-readonly]="readonly() ? 'true' : null"
        [attr.aria-label]="label() ? null : ariaLabel()"
        [attr.aria-invalid]="fieldError() ? 'true' : null"
        [attr.aria-describedby]="descriptionId()"
        [style.background-image]="trackGradient()"
        (input)="handleInput($event)"
        (blur)="onTouched()"
      />
    </div>
    @if (descriptionId(); as id) {
      <n-field-message [id]="id" [hint]="hint()" [error]="fieldError()" />
    }
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-slider {
        display: flex;
        flex-direction: column;
        width: 100%;
      }

      .n-slider__header {
        display: flex;
        justify-content: space-between;
        gap: var(--n-space-3);
        margin-bottom: 6px;
      }

      .n-slider__label {
        font-size: var(--n-font-size-13);
        color: var(--n-text-1);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-slider__value {
        font-family: var(--n-font-mono);
        margin-inline-start: auto;
        font-size: var(--n-font-size-12);
        color: var(--n-text-1);
        font-weight: var(--n-font-weight-semibold, 600);
      }

      .n-slider__input {
        box-sizing: border-box;
        width: 100%;
        /* The track stays 4px high: the padding only makes the area to press taller. */
        height: var(--n-touch-target, 20px);
        padding: calc((var(--n-touch-target, 20px) - 4px) / 2) 0;
        background: transparent content-box;
        border-radius: 99px;
        appearance: none;
        -webkit-appearance: none;
        cursor: pointer;
        outline: none;
        margin: 0;
        transition: opacity var(--n-transition-fast);
      }

      /* Webkit / Blink */
      .n-slider__input::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: #ffffff;
        border: none;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
        transition: transform var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-slider__input::-webkit-slider-thumb:hover {
          transform: scale(1.2);
        }
      }

      /* Firefox */
      .n-slider__input::-moz-range-thumb {
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: #ffffff;
        border: none;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
        transition: transform var(--n-transition-fast);
      }

      @media (hover: hover) {
        .n-slider__input::-moz-range-thumb:hover {
          transform: scale(1.2);
        }
      }

      .n-slider--disabled {
        opacity: 0.5;
      }

      .n-slider--disabled .n-slider__input {
        cursor: not-allowed;
      }

      .n-slider--invalid .n-slider__value {
        color: var(--n-color-danger);
      }

      /* Each engine ignores the whole rule if it contains the other selector. */
      .n-slider--invalid .n-slider__input::-webkit-slider-thumb {
        box-shadow: 0 0 0 2px var(--n-color-danger);
      }

      .n-slider--invalid .n-slider__input::-moz-range-thumb {
        box-shadow: 0 0 0 2px var(--n-color-danger);
      }

      .n-slider__input:focus-visible::-webkit-slider-thumb {
        outline: 2px solid var(--n-color-primary);
        outline-offset: 3px;
      }

      .n-slider__input:focus-visible::-moz-range-thumb {
        outline: 2px solid var(--n-color-primary);
        outline-offset: 3px;
      }

      @media (forced-colors: active) {
        /* The track is a gradient, which the browser would remove. */
        .n-slider__input {
          --n-slider-fill: Highlight;
          --n-slider-rest: GrayText;

          forced-color-adjust: none;
        }

        .n-slider__input::-webkit-slider-thumb {
          background: CanvasText;
        }

        .n-slider__input::-moz-range-thumb {
          background: CanvasText;
        }

        .n-slider__input:focus-visible::-webkit-slider-thumb {
          outline-color: Highlight;
        }

        .n-slider__input:focus-visible::-moz-range-thumb {
          outline-color: Highlight;
        }
      }
    `,
  ],
})
export class NSlider implements ControlValueAccessor {
  /** Visible slider label. */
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
  /** Lowest value. */
  readonly min = input(0, { transform: limitAttribute(0) });
  /** Highest value. */
  readonly max = input(100, { transform: limitAttribute(100) });
  /** Distance between allowed values. */
  readonly step = input(1, { transform: numberAttribute });
  /** Displays numeric value badge. */
  readonly showValue = input(true, { transform: booleanAttribute });
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Accent fill color token. */
  readonly color = input<NSliderColor>('primary');

  /** Emitted with the new value when the user changes it. */
  readonly valueChange = output<number>();

  protected readonly inputId = injectFieldId('slider');
  private readonly messageId = `${this.inputId}-message`;
  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
  );
  private readonly nativeInput =
    viewChild<ElementRef<HTMLInputElement>>('nativeInput');
  private readonly renderer = inject(Renderer2);
  private readonly formValue = signal<number | null | undefined>(undefined);
  private readonly formDisabled = signal(false);
  private onChange: (value: number) => void = () => {};
  protected onTouched: () => void = () => {};

  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );
  private readonly standaloneValue = linkedSignal(() => this.value());
  protected readonly currentValue = computed(() => {
    const formValue = this.formValue();
    return formValue === undefined
      ? this.standaloneValue()
      : this.normalizeFormValue(formValue);
  });

  readonly trackGradient = computed(() => {
    const minVal = this.min();
    const maxVal = this.max();
    const val = this.currentValue();
    const pct =
      maxVal > minVal ? ((val - minVal) / (maxVal - minVal)) * 100 : 0;

    let colorStr = 'var(--n-color-primary)';
    if (this.color() === 'secondary') {
      colorStr = 'var(--n-color-secondary)';
    } else if (this.color() === 'tertiary') {
      colorStr = 'var(--n-color-tertiary)';
    }

    return `linear-gradient(calc(90deg * var(--n-dir, 1)), var(--n-slider-fill, ${colorStr}) ${pct}%, var(--n-slider-rest, rgb(var(--n-ink) / 0.14)) ${pct}%)`;
  });

  writeValue(value: unknown): void {
    this.formValue.set(
      typeof value === 'number' && Number.isFinite(value) ? value : null,
    );
    const input = this.nativeInput();
    if (input) {
      this.renderer.setProperty(
        input.nativeElement,
        'value',
        this.currentValue(),
      );
    }
  }

  registerOnChange(onChange: (value: number) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  handleInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    if (this.isLocked()) {
      // A range has no native read-only state, so the thumb goes back.
      el.value = String(this.currentValue());
      return;
    }
    const val = Number(el.value);
    if (this.formValue() !== undefined) {
      this.formValue.set(val);
      this.onChange(val);
    } else {
      this.standaloneValue.set(val);
    }
    this.valueChange.emit(val);
  }

  private normalizeFormValue(value: number | null): number {
    const min = this.min();
    const max = Math.max(min, this.max());
    const configuredStep = this.step();
    const step =
      configuredStep > 0 && Number.isFinite(configuredStep)
        ? configuredStep
        : 1;
    const clamped = Math.min(max, Math.max(min, value ?? min));

    // Round the ratios before snapping to avoid dropping a decimal endpoint.
    const steps = Math.round(Number(((clamped - min) / step).toPrecision(15)));
    const lastStep = Math.floor(Number(((max - min) / step).toPrecision(15)));
    return Number((min + Math.min(steps, lastStep) * step).toPrecision(15));
  }
}
