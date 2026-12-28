import {
  booleanAttribute,
  Component,
  computed,
  forwardRef,
  input,
  model,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { keepTouch } from '../drag/keep-touch.js';
import { injectFieldError, limitAttribute } from '../forms/field-error.js';
import { injectFieldId, NFieldMessage } from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';

/**
 * Dial to pick a number by dragging or with the keyboard. Works with Angular
 * forms.
 */
@Component({
  selector: 'n-knob',
  standalone: true,
  imports: [NFieldMessage],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NKnob),
      multi: true,
    },
  ],
  template: `
    <div
      class="n-knob"
      [class.n-knob--disabled]="isDisabled()"
      [class.n-knob--invalid]="!!fieldError()"
    >
      @if (label()) {
        <div class="n-knob__label">{{ label() }}</div>
      }
      <svg
        width="80"
        height="80"
        viewBox="0 0 80 80"
        class="n-knob__svg"
        role="slider"
        [attr.tabindex]="isDisabled() ? -1 : 0"
        [attr.aria-label]="label() || t.knob"
        [attr.aria-valuemin]="min()"
        [attr.aria-valuemax]="max()"
        [attr.aria-valuenow]="currentValue()"
        [attr.aria-invalid]="fieldError() ? 'true' : null"
        [attr.aria-describedby]="descriptionId()"
        [attr.aria-disabled]="isDisabled() ? 'true' : null"
        [attr.aria-readonly]="readonly() ? 'true' : null"
        (pointerdown)="onPointerDown($event)"
        (pointermove)="onPointerMove($event)"
        (touchmove)="onTouchMove($event)"
        (pointerup)="stopDragging()"
        (pointercancel)="stopDragging()"
        (lostpointercapture)="stopDragging()"
        (keydown)="handleKeydown($event)"
        (blur)="onTouched()"
      >
        <defs>
          <linearGradient [attr.id]="gradientId" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--n-color-primary)" />
            <stop offset="100%" stop-color="var(--n-color-secondary)" />
          </linearGradient>
        </defs>
        <circle
          cx="40"
          cy="40"
          r="30"
          fill="none"
          stroke="rgb(var(--n-ink) / 0.14)"
          stroke-width="7"
        />
        <circle
          cx="40"
          cy="40"
          r="30"
          fill="none"
          [attr.stroke]="'url(#' + gradientId + ')'"
          stroke-width="7"
          stroke-linecap="round"
          [attr.stroke-dasharray]="circumference"
          [attr.stroke-dashoffset]="dashOffset()"
          transform="rotate(-90 40 40)"
          class="n-knob__arc"
        />
        <text x="40" y="45" text-anchor="middle" class="n-knob__text">
          {{ displayValue() }}
        </text>
      </svg>
      @if (descriptionId(); as id) {
        <n-field-message [id]="id" [hint]="hint()" [error]="fieldError()" />
      } @else {
        <div class="n-knob__hint">{{ t.dragToAdjust }}</div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        box-sizing: border-box;
      }

      .n-knob {
        display: flex;
        flex-direction: column;
        align-items: center;
        box-sizing: border-box;
      }

      .n-knob__label {
        font-size: var(--n-font-size-11);
        font-family: var(--n-font-mono);
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--n-text-2);
        margin-bottom: 8px;
        text-align: center;
      }

      .n-knob__svg {
        cursor: ns-resize;
        user-select: none;
        /* A drag changes the value, so it must not scroll the page. */
        touch-action: none;
      }

      .n-knob--disabled .n-knob__svg {
        cursor: not-allowed;
        touch-action: auto;
        opacity: 0.58;
      }

      .n-knob__svg:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: 2px;
        border-radius: 50%;
      }

      .n-knob__arc {
        transition: stroke-dashoffset 0.1s;
      }

      .n-knob__text {
        font-family: var(--n-font-mono);
        font-size: 15px;
        font-weight: 700;
        direction: ltr;
        fill: var(--n-text-1);
      }

      .n-knob__hint {
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-11);
        color: var(--n-text-2);
        margin-top: 4px;
        text-transform: lowercase;
      }

      .n-knob--invalid .n-knob__text {
        fill: var(--n-color-danger);
      }

      @media (forced-colors: active) {
        circle:first-of-type {
          stroke: GrayText;
        }

        circle:last-of-type {
          stroke: Highlight;
        }

        /* The browser does not change the color of the text of an SVG. */
        .n-knob__text.n-knob__text {
          fill: CanvasText;
        }
      }
    `,
  ],
})
export class NKnob implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  /** Visible label of the dial. */
  readonly label = input<string | undefined>(undefined);
  /** Help text below the dial. Replaces the default one. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Lowest value. */
  readonly min = input(0, { transform: limitAttribute(0) });
  /** Highest value. */
  readonly max = input(100, { transform: limitAttribute(100) });
  /** Distance between the values that the user can pick. */
  readonly step = input(1, { transform: numberAttribute });
  /** Prevents interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Keeps the value: the field takes the focus, but people cannot change it. */
  readonly readonly = input(false, { transform: booleanAttribute });

  /** Current dial value. */
  readonly value = model<number>(60);
  /** Emits updated numeric value. */
  readonly change = output<number>();

  private readonly fieldId = injectFieldId('knob');
  protected readonly gradientId = `${this.fieldId}-gradient`;
  private readonly messageId = `${this.fieldId}-message`;
  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
  );

  readonly circumference = 188.5; // 2 * pi * r = 2 * 3.14159 * 30
  private readonly formValue = signal<number | null | undefined>(undefined);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  protected readonly isLocked = computed(
    () => this.isDisabled() || this.readonly(),
  );
  protected readonly currentValue = computed(() => {
    const value = this.formValue();
    return value === undefined ? this.value() : this.clamp(value ?? this.min());
  });
  private onChange: (value: number) => void = () => {};
  protected onTouched: () => void = () => {};
  private activePointer: number | null = null;
  private startY = 0;
  private startValue = 0;

  writeValue(value: unknown): void {
    this.formValue.set(
      typeof value === 'number' && Number.isFinite(value) ? value : null,
    );
  }

  registerOnChange(onChange: (value: number) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
    if (disabled) {
      this.stopDragging();
    }
  }

  dashOffset(): number {
    const minVal = this.min();
    const maxVal = this.max();
    const currentVal = this.currentValue();

    const percent =
      maxVal > minVal ? (currentVal - minVal) / (maxVal - minVal) : 0;
    const clamped = Math.max(0, Math.min(1, percent));
    return this.circumference * (1 - clamped);
  }

  displayValue(): number {
    const value = this.currentValue();
    return Number.isInteger(this.step()) ? Math.round(value) : value;
  }

  protected onPointerDown(event: PointerEvent): void {
    if (
      this.isLocked() ||
      this.activePointer !== null ||
      event.button !== 0
    ) {
      return;
    }
    const dial = event.currentTarget as SVGSVGElement;
    this.activePointer = event.pointerId;
    this.startY = event.clientY;
    this.startValue = this.currentValue();
    dial.setPointerCapture(event.pointerId);
    dial.focus();
    event.preventDefault();
  }

  protected handleKeydown(event: KeyboardEvent): void {
    if (this.isLocked()) {
      return;
    }
    let value: number;
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowRight':
        value = this.snap(this.currentValue() + this.step());
        break;
      case 'ArrowDown':
      case 'ArrowLeft':
        value = this.snap(this.currentValue() - this.step());
        break;
      case 'PageUp':
        value = this.snap(this.currentValue() + 10 * this.step());
        break;
      case 'PageDown':
        value = this.snap(this.currentValue() - 10 * this.step());
        break;
      case 'Home':
        value = this.min();
        break;
      case 'End':
        value = this.max();
        break;
      default:
        return;
    }
    event.preventDefault();
    this.commit(value);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.isLocked() || event.pointerId !== this.activePointer) return;

    const deltaY = this.startY - event.clientY;
    // Map pixels dragged to value delta (sensitivity: 0.5 value points per pixel)
    const deltaVal = deltaY * 0.5;
    const value = this.snap(this.startValue + deltaVal);
    if (value !== this.currentValue()) {
      this.commit(value);
    }
  }

  protected onTouchMove(event: TouchEvent): void {
    if (this.activePointer !== null) keepTouch(event);
  }

  protected stopDragging(): void {
    this.activePointer = null;
  }

  private clamp(value: number): number {
    return Math.max(this.min(), Math.min(this.max(), value));
  }

  /** Nearest allowed value, counting the steps from the lowest one. */
  private snap(value: number): number {
    const min = this.min();
    const step = this.step() > 0 ? this.step() : 1;
    const steps = Math.round((value - min) / step);
    return this.clamp(Number((min + steps * step).toPrecision(15)));
  }

  private commit(value: number): void {
    if (this.formValue() !== undefined) {
      this.formValue.set(value);
      this.onChange(value);
    }
    this.value.set(value);
    this.change.emit(value);
  }
}
