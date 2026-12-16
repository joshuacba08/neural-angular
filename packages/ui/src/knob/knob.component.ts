import {
  Component,
  computed,
  forwardRef,
  HostListener,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';

/**
 * Dial to pick a number by dragging or with the keyboard. Works with Angular
 * forms.
 */
@Component({
  selector: 'n-knob',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NKnob),
      multi: true,
    },
  ],
  template: `
    <div class="n-knob" [class.n-knob--disabled]="formDisabled()">
      @if (label()) {
        <div class="n-knob__label">{{ label() }}</div>
      }
      <svg
        width="80"
        height="80"
        viewBox="0 0 80 80"
        class="n-knob__svg"
        role="slider"
        [attr.tabindex]="formDisabled() ? -1 : 0"
        [attr.aria-label]="label() || t.knob"
        [attr.aria-valuemin]="min()"
        [attr.aria-valuemax]="max()"
        [attr.aria-valuenow]="currentValue()"
        [attr.aria-disabled]="formDisabled() ? 'true' : null"
        (mousedown)="onMouseDown($event)"
        (keydown)="handleKeydown($event)"
        (blur)="onTouched()"
      >
        <defs>
          <linearGradient id="kng" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#4285F4" />
            <stop offset="100%" stop-color="#7B5CF6" />
          </linearGradient>
        </defs>
        <circle
          cx="40"
          cy="40"
          r="30"
          fill="none"
          stroke="rgb(var(--n-ink) / 0.06)"
          stroke-width="7"
        />
        <circle
          cx="40"
          cy="40"
          r="30"
          fill="none"
          stroke="url(#kng)"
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
      <div class="n-knob__hint">{{ t.dragToAdjust }}</div>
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
        font-size: 9px;
        font-family: var(--n-font-mono);
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--n-text-3);
        margin-bottom: 8px;
        align-self: flex-start;
      }

      .n-knob__svg {
        cursor: ew-resize;
        user-select: none;
      }

      .n-knob--disabled .n-knob__svg {
        cursor: not-allowed;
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
        fill: var(--n-text-1);
      }

      .n-knob__hint {
        font-family: var(--n-font-mono);
        font-size: 9.5px;
        color: var(--n-text-3);
        margin-top: 4px;
        text-transform: lowercase;
      }
    `,
  ],
})
export class NKnob implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  /** Visible label of the dial. */
  readonly label = input<string | undefined>(undefined);
  /** Lowest value. */
  readonly min = input<number>(0);
  /** Highest value. */
  readonly max = input<number>(100);

  /** Current dial value. */
  readonly value = model<number>(60);
  /** Emits updated numeric value. */
  readonly change = output<number>();

  readonly circumference = 188.5; // 2 * pi * r = 2 * 3.14159 * 30
  private readonly formValue = signal<number | null | undefined>(undefined);
  protected readonly formDisabled = signal(false);
  protected readonly currentValue = computed(() => {
    const value = this.formValue();
    return value === undefined ? this.value() : this.clamp(value ?? this.min());
  });
  private onChange: (value: number) => void = () => {};
  protected onTouched: () => void = () => {};
  private isDragging = false;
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
      this.isDragging = false;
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
    return Math.round(this.currentValue());
  }

  onMouseDown(event: any): void {
    if (this.formDisabled()) {
      return;
    }
    this.isDragging = true;
    this.startY = event.clientY;
    this.startValue = this.currentValue();
    event.currentTarget?.focus?.();
    event.preventDefault();
  }

  protected handleKeydown(event: KeyboardEvent): void {
    if (this.formDisabled()) {
      return;
    }
    let value: number;
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowRight':
        value = this.currentValue() + 1;
        break;
      case 'ArrowDown':
      case 'ArrowLeft':
        value = this.currentValue() - 1;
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
    this.commit(this.clamp(value));
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: any): void {
    if (!this.isDragging) return;

    const deltaY = this.startY - event.clientY;
    // Map pixels dragged to value delta (sensitivity: 0.5 value points per pixel)
    const deltaVal = deltaY * 0.5;
    this.commit(this.clamp(this.startValue + deltaVal));
  }

  @HostListener('document:mouseup')
  onMouseUp(): void {
    this.isDragging = false;
  }

  private clamp(value: number): number {
    return Math.max(this.min(), Math.min(this.max(), value));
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
