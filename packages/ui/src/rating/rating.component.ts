import { NgTemplateOutlet } from '@angular/common';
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
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectFieldError, limitAttribute } from '../forms/field-error.js';
import {
  injectFieldId,
  NFieldLabel,
  NFieldMessage,
} from '../forms/field-parts.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';

/** Rating with stars. Works with Angular forms. */
@Component({
  selector: 'n-rating',
  standalone: true,
  imports: [NFieldLabel, NFieldMessage, NgTemplateOutlet],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NRating),
      multi: true,
    },
  ],
  host: { '(focusout)': 'handleFocusOut($event)' },
  template: `
    @if (label(); as text) {
      <n-field-label [id]="labelId" [label]="text" [required]="required()" />
    }
    <div
      class="n-rating"
      [class.n-rating--disabled]="isDisabled()"
      [class.n-rating--invalid]="!!fieldError()"
    >
      <div
        class="n-rating__stars"
        [attr.role]="readonly() ? 'img' : 'group'"
        [attr.aria-disabled]="isDisabled() && !readonly() ? 'true' : null"
        [attr.aria-label]="
          readonly() ? readonlyName() : label() ? null : ariaLabel()
        "
        [attr.aria-labelledby]="label() && !readonly() ? labelId : null"
        [attr.aria-describedby]="descriptionId()"
        (mouseleave)="clearHover()"
      >
        @for (star of stars(); track $index; let i = $index) {
          @if (readonly()) {
            <span
              class="n-rating__star n-rating__star--readonly"
              [class.n-rating__star--on]="i < currentValue()"
            >
              <ng-container [ngTemplateOutlet]="starIcon" />
            </span>
          } @else {
            <button
              type="button"
              class="n-rating__star"
              [class.n-rating__star--on]="i < active()"
              [disabled]="isDisabled()"
              [attr.aria-label]="i + 1 + ' / ' + max()"
              [attr.aria-pressed]="i + 1 === currentValue()"
              (click)="rate(i + 1)"
              (mouseenter)="setHover(i + 1)"
            >
              <ng-container [ngTemplateOutlet]="starIcon" />
            </button>
          }
        }
      </div>
      <ng-template #starIcon>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
          />
        </svg>
      </ng-template>

      @if (showValue()) {
        <span class="n-rating__value"><bdi dir="ltr">{{ currentValue() }} / {{ max() }}</bdi></span>
      }
    </div>
    @if (descriptionId(); as id) {
      <n-field-message [id]="id" [hint]="hint()" [error]="fieldError()" />
    }
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }

      .n-rating {
        display: inline-grid;
        gap: var(--n-space-2);
        justify-items: start;
      }

      .n-rating__stars {
        display: flex;
        gap: var(--n-space-1);
      }

      .n-rating__star {
        display: inline-flex;
        padding: 0;
        border: 0;
        background: transparent;
        color: color-mix(in srgb, var(--n-text-1) 24%, transparent);
        cursor: pointer;
        transition:
          color var(--n-transition-fast),
          filter var(--n-transition-fast),
          transform var(--n-transition-fast);
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
        align-items: center;
        justify-content: center;
      }

      .n-rating__star--readonly {
        min-width: 0;
        min-height: 0;
        cursor: default;
      }

      .n-rating__star svg {
        width: 26px;
        height: 26px;
      }

      @media (hover: hover) {
        .n-rating__star:hover:not(:disabled) {
          transform: scale(1.08);
        }
      }

      .n-rating__star--on {
        color: var(--n-color-warning);
        filter: drop-shadow(
          0 0 5px color-mix(in srgb, var(--n-color-warning) 40%, transparent)
        );
      }

      .n-rating__star:disabled {
        cursor: default;
      }

      .n-rating__star:focus-visible {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
        border-radius: var(--n-radius-sm);
      }

      .n-rating__value {
        color: var(--n-text-2);
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-11);
      }

      @media (prefers-reduced-motion: reduce) {
        .n-rating__star {
          transition: none;
        }
      }

      .n-rating--disabled .n-rating__star {
        cursor: not-allowed;
        opacity: 0.45;
      }

      .n-rating--invalid .n-rating__star:not(.n-rating__star--on) {
        color: color-mix(in srgb, var(--n-color-danger) 55%, transparent);
      }

      @media (forced-colors: active) {
        .n-rating__star svg {
          fill: none;
          stroke: CanvasText;
          stroke-width: 1.5;
        }

        .n-rating__star--on {
          filter: none;
        }

        .n-rating__star--on svg {
          fill: Highlight;
          stroke: Highlight;
        }
      }
    `,
  ],
})
export class NRating implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  /** Visible label above the field. */
  readonly label = input<string | undefined>(undefined);
  /** Help text below the field. */
  readonly hint = input<string | undefined>(undefined);
  /** Error message. Replaces the hint and marks the field as invalid. */
  readonly error = input<string | undefined>(undefined);
  protected readonly fieldError = injectFieldError(this.error);
  /** Selected star score. */
  readonly value = input(0, { transform: numberAttribute });
  /** Number of stars. */
  readonly max = input(5, { transform: limitAttribute(5) });
  /** Displays score without allowing interaction. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Disables rating interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Marks the field as required. Needs `label`. The user can then change the
   * score but not remove it.
   */
  readonly required = input(false, { transform: booleanAttribute });
  /** Shows the rating as text next to the stars. */
  readonly showValue = input(false, { transform: booleanAttribute });
  /** Accessible name for screen readers when there is no `label`. */
  readonly ariaLabel = input(this.t.rating);
  /** Emitted with the new value when the user changes it. */
  readonly valueChange = output<number>();

  private readonly fieldId = injectFieldId('rating');
  protected readonly labelId = `${this.fieldId}-label`;
  private readonly messageId = `${this.fieldId}-message`;
  protected readonly descriptionId = computed(() =>
    this.fieldError() || this.hint() ? this.messageId : null,
  );
  private readonly hoverState = signal<number | null>(null);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly formValue = signal<number | undefined>(undefined);
  private readonly formDisabled = signal(false);
  private onChange: (rating: number) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled(),
  );
  private readonly standaloneValue = linkedSignal(() => this.value());
  protected readonly currentValue = computed(
    () => this.formValue() ?? this.standaloneValue(),
  );
  protected readonly readonlyName = computed(
    () =>
      `${this.label() || this.ariaLabel()}: ${this.currentValue()} / ${this.max()}`,
  );

  readonly stars = computed(() => Array.from({ length: this.max() }));
  readonly active = computed(() => this.hoverState() ?? this.currentValue());

  writeValue(value: unknown): void {
    this.formValue.set(
      typeof value === 'number' && Number.isFinite(value) ? value : 0,
    );
    this.clearHover();
  }

  registerOnChange(onChange: (rating: number) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
    if (disabled) {
      this.clearHover();
    }
  }

  protected handleFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.onTouched();
    }
  }

  rate(next: number): void {
    if (this.isDisabled() || this.readonly()) {
      return;
    }

    const isSelected = next === this.currentValue();
    if (isSelected && this.required()) {
      return;
    }
    const rating = isSelected ? 0 : next;
    if (this.formValue() !== undefined) {
      this.formValue.set(rating);
      this.onChange(rating);
    } else {
      this.standaloneValue.set(rating);
    }
    this.valueChange.emit(rating);
  }

  setHover(next: number): void {
    if (this.isDisabled() || this.readonly()) {
      return;
    }

    this.hoverState.set(next);
  }

  clearHover(): void {
    this.hoverState.set(null);
  }
}
