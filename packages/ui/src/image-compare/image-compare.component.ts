import {
  booleanAttribute,
  Component,
  computed,
  forwardRef,
  input,
  model,
  signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { keepTouch } from '../drag/keep-touch.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type { NImageCompareBeforeMode, NImageCompareOrientation } from './image-compare.types.js';

/** Compares two images with a draggable divider. Works with Angular forms. */
@Component({
  selector: 'n-image-compare, n-compare',
  standalone: true,
  imports: [NIcon],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NImageCompare),
      multi: true,
    },
  ],
  template: `
    <figure
      class="n-image-compare"
      [class.n-image-compare--vertical]="orientation() === 'vertical'"
      [class.n-image-compare--disabled]="isDisabled()"
    >
      <div class="n-image-compare__stage">
        <img
          class="n-image-compare__image n-image-compare__image--after"
          [src]="afterSrc()"
          [alt]="afterAlt()"
        />
        @if (resolvedBeforeMode() === 'filter') {
          <img
            class="n-image-compare__image n-image-compare__image--before n-image-compare__image--filtered"
            [src]="afterSrc()"
            alt=""
            aria-hidden="true"
            [style.clip-path]="clipPath()"
          />
        } @else {
          <img
            class="n-image-compare__image n-image-compare__image--before"
            [src]="beforeSrc()"
            [alt]="beforeAlt()"
            [style.clip-path]="clipPath()"
          />
        }

        <span
          class="n-image-compare__divider"
          aria-hidden="true"
          [style.left.%]="orientation() === 'horizontal' ? clampedValue() : null"
          [style.top.%]="orientation() === 'vertical' ? clampedValue() : null"
        >
          <span
            class="n-image-compare__handle"
            [class.n-image-compare__handle--vertical]="orientation() === 'vertical'"
          >
            <n-icon name="chevrons-left-right" size="xs" />
          </span>
        </span>

        @if (showLabels()) {
          <span class="n-image-compare__label n-image-compare__label--before">
            {{ beforeLabel() }}
          </span>
          <span class="n-image-compare__label n-image-compare__label--after">
            {{ afterLabel() }}
          </span>
        }

        <!-- Above the images, so that they keep their alternative text. -->
        <div
          class="n-image-compare__slider"
          [attr.tabindex]="isDisabled() ? -1 : 0"
          role="slider"
          [attr.aria-disabled]="isDisabled()"
          [attr.aria-valuemin]="0"
          [attr.aria-valuemax]="100"
          [attr.aria-valuenow]="percentage()"
          [attr.aria-valuetext]="percentage() + '%'"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-orientation]="orientation()"
          (pointerdown)="onPointerDown($event)"
          (pointermove)="onPointerMove($event)"
          (touchmove)="onTouchMove($event)"
          (pointerup)="onPointerUp($event)"
          (pointercancel)="onPointerUp($event)"
          (keydown)="onKeyDown($event)"
          (blur)="onTouched()"
        ></div>

        @if (showSnapControls()) {
          <div class="n-image-compare__snaps">
            @for (percent of [0, 50, 100]; track percent) {
              <button
                type="button"
                class="n-ic-snap"
                [disabled]="isDisabled()"
                (click)="snapTo(percent)"
              >
                {{ percent }}%
              </button>
            }
            <span class="n-ic-pct" aria-hidden="true">{{ percentage() }}%</span>
          </div>
        }
      </div>
    </figure>
  `,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
      }

      .n-image-compare {
        margin: 0;
      }

      .n-image-compare__stage {
        position: relative;
        overflow: hidden;
        min-height: 260px;
        aspect-ratio: 16 / 9;
        border: 1px solid var(--n-media-preview-border);
        border-radius: var(--n-radius-2xl);
        background: var(--n-media-preview-bg);
        isolation: isolate;
        user-select: none;
      }

      .n-image-compare__slider {
        position: absolute;
        z-index: 5;
        inset: 0;
        cursor: col-resize;
        outline: none;
        /* The page still scrolls in the direction the divider does not move. */
        touch-action: pan-y;
      }

      .n-image-compare__stage:has(.n-image-compare__slider:focus-visible) {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      .n-image-compare__image {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        pointer-events: none;
      }

      .n-image-compare__image--before {
        z-index: 2;
      }

      .n-image-compare__image--filtered {
        filter: saturate(0.18) contrast(0.78) brightness(0.6) blur(1px);
      }

      .n-image-compare--vertical .n-image-compare__slider {
        cursor: row-resize;
        touch-action: pan-x;
      }

      .n-image-compare__divider {
        position: absolute;
        z-index: 3;
        top: 0;
        bottom: 0;
        width: 2px;
        transform: translateX(-50%);
        background: var(--n-image-compare-handle-border);
        box-shadow: 0 0 12px color-mix(in srgb, var(--n-image-compare-handle-border) 32%, transparent);
        pointer-events: none;
      }

      .n-image-compare--vertical .n-image-compare__divider {
        top: auto;
        right: 0;
        bottom: auto;
        left: 0;
        width: auto;
        height: 2px;
        transform: translateY(-50%);
      }

      .n-image-compare__handle {
        position: absolute;
        top: 50%;
        left: 50%;
        width: 38px;
        height: 38px;
        border-radius: var(--n-radius-full);
        background: var(--n-image-compare-handle-bg);
        color: rgba(0, 0, 0, 0.72);
        box-shadow: 0 2px 14px rgba(0, 0, 0, 0.55);
        transform: translate(-50%, -50%);
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .n-image-compare__handle--vertical {
        transform: translate(-50%, -50%) rotate(90deg);
      }

      .n-image-compare__label {
        position: absolute;
        z-index: 4;
        top: var(--n-space-3);
        display: inline-flex;
        align-items: center;
        gap: var(--n-space-1);
        padding: 3px 10px;
        border: 1px solid var(--n-border-2);
        border-radius: var(--n-radius-full);
        backdrop-filter: blur(8px);
        color: var(--n-text-1);
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-10);
        font-weight: var(--n-font-weight-semibold);
        line-height: 1.2;
        pointer-events: none;
      }

      .n-image-compare__label--before {
        left: var(--n-space-3);
        background: rgba(0, 0, 0, 0.58);
        border-color: rgba(255, 255, 255, 0.12);
        color: rgba(255, 255, 255, 0.72);
      }

      .n-image-compare__label--after {
        right: var(--n-space-3);
        background: color-mix(in srgb, var(--n-color-primary) 24%, transparent);
        border-color: color-mix(in srgb, var(--n-color-primary) 42%, var(--n-border-1));
        color: var(--n-color-primary-light);
      }

      .n-image-compare--disabled {
        opacity: 0.62;
      }

      .n-image-compare--disabled .n-image-compare__slider {
        cursor: not-allowed;
        pointer-events: none;
      }

      .n-image-compare__snaps {
        position: absolute;
        left: 50%;
        bottom: 12px;
        transform: translateX(-50%);
        z-index: 6;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 6px;
        border-radius: 999px;
        background: rgba(10, 10, 20, 0.78);
        border: 1px solid rgba(255, 255, 255, 0.14);
        backdrop-filter: blur(8px);
      }

      .n-ic-snap {
        border: 0;
        border-radius: 999px;
        padding: 3px 8px;
        background: transparent;
        color: rgba(255, 255, 255, 0.78);
        font-family: var(--n-font-mono);
        font-size: 11px;
        line-height: 13px;
        cursor: pointer;
        min-height: var(--n-touch-target, auto);
      }

      .n-ic-snap:focus-visible {
        outline: 2px solid #fff;
      }

      .n-ic-snap:disabled {
        cursor: not-allowed;
      }

      @media (hover: hover) {
        .n-ic-snap:hover:not(:disabled) {
          background: color-mix(in srgb, var(--n-color-secondary) 34%, transparent);
          color: #fff;
        }
      }

      .n-ic-pct {
        padding: 0 6px;
        font-family: var(--n-font-mono);
        font-size: 11px;
        font-weight: 700;
        color: var(--n-color-primary-bright);
      }

      @media (forced-colors: active) {
        .n-image-compare__divider {
          background: CanvasText;
        }

        .n-image-compare__handle {
          outline: 2px solid CanvasText;
          background: Canvas;
        }
      }
    `,
  ],
})
export class NImageCompare implements ControlValueAccessor {
  protected readonly t = injectNeuralMessages();
  /** URL of the original image. */
  readonly beforeSrc = input('');
  /** URL of the processed image. */
  readonly afterSrc = input('');
  /** Alternative text of the original image. */
  readonly beforeAlt = input(this.t.beforeImage);
  /** Alternative text of the processed image. */
  readonly afterAlt = input(this.t.afterImage);
  /**
   * `filter` simulates the original by degrading the processed image. It is
   * also used when `beforeSrc` is missing or equals `afterSrc`.
   */
  readonly beforeMode = input<NImageCompareBeforeMode>('image');
  /** Position of the divider, as a percentage. */
  readonly value = model(50);
  /** Direction in which the divider moves. */
  readonly orientation = input<NImageCompareOrientation>('horizontal');
  /** Shows a label on each side. */
  readonly showLabels = input(true, { transform: booleanAttribute });
  /** Label of the original side. */
  readonly beforeLabel = input(this.t.beforeLabel);
  /** Label of the processed side. */
  readonly afterLabel = input(this.t.afterLabel);
  /** Prevents moving the divider. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Displays quick 0% / 50% / 100% snap buttons and live split percentage. */
  readonly showSnapControls = input(false, { transform: booleanAttribute });

  /** Accessible name of the divider. */
  readonly ariaLabel = input(this.t.comparisonPosition);

  private dragging = false;
  /** Where a finger landed, until it is clear whether it moves the divider. */
  private touchStart: { x: number; y: number } | null = null;
  private readonly formValue = signal<number | undefined>(undefined);
  private readonly formDisabled = signal(false);
  private onChange: (value: number) => void = () => {};
  protected onTouched: () => void = () => {};

  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  readonly clampedValue = computed(() => {
    const raw = Number(this.formValue() ?? this.value());
    const resolved = Number.isFinite(raw) ? raw : 50;

    return Math.min(Math.max(resolved, 0), 100);
  });
  /** Position without decimals, to show and to announce. */
  protected readonly percentage = computed(() =>
    Math.round(this.clampedValue()),
  );
  readonly resolvedBeforeMode = computed<NImageCompareBeforeMode>(() => {
    if (this.beforeMode() === 'filter') {
      return 'filter';
    }

    return this.beforeSrc() && this.beforeSrc() !== this.afterSrc() ? 'image' : 'filter';
  });
  readonly clipPath = computed(() => {
    const hidden = 100 - this.clampedValue();

    if (this.orientation() === 'vertical') {
      return `inset(0 0 ${hidden}% 0)`;
    }

    return `inset(0 ${hidden}% 0 0)`;
  });

  writeValue(value: unknown): void {
    this.formValue.set(typeof value === 'number' && Number.isFinite(value) ? value : 50);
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

  snapTo(percent: number): void {
    if (this.isDisabled()) return;
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    if (this.formValue() !== undefined) {
      this.formValue.set(clamped);
      this.onChange(clamped);
    }
    this.value.set(clamped);
  }

  onPointerDown(event: PointerEvent): void {
    if (this.isDisabled() || event.button !== 0) {
      return;
    }

    if (event.pointerType === 'touch') {
      this.touchStart = { x: event.clientX, y: event.clientY };
      return;
    }

    this.dragging = true;
    if (event.currentTarget instanceof HTMLElement) {
      event.currentTarget.focus({ preventScroll: true });
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    this.updateFromPointer(event);
    event.preventDefault();
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.dragging || this.isDisabled()) {
      return;
    }

    this.updateFromPointer(event);
    event.preventDefault();
  }

  protected onTouchMove(event: TouchEvent): void {
    const start = this.touchStart;
    if (start) {
      const dx = Math.abs(event.touches[0].clientX - start.x);
      const dy = Math.abs(event.touches[0].clientY - start.y);
      this.touchStart = null;
      this.dragging = this.orientation() === 'vertical' ? dy >= dx : dx >= dy;
    }
    if (this.dragging) keepTouch(event);
  }

  onPointerUp(event: PointerEvent): void {
    // A tap moves the divider there.
    if (this.touchStart && event.type === 'pointerup') {
      this.updateFromPointer(event);
    }
    this.touchStart = null;

    if (!this.dragging) {
      return;
    }

    this.dragging = false;

    if (event.currentTarget instanceof HTMLElement && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  onKeyDown(event: KeyboardEvent): void {
    if (this.isDisabled()) {
      return;
    }

    const step = event.shiftKey ? 10 : 2;
    let next = this.clampedValue();

    const vertical = this.orientation() === 'vertical';
    if (event.key === 'ArrowLeft' || (vertical && event.key === 'ArrowUp')) {
      next -= step;
    } else if (
      event.key === 'ArrowRight' ||
      (vertical && event.key === 'ArrowDown')
    ) {
      next += step;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = 100;
    } else {
      return;
    }

    event.preventDefault();
    this.updateValue(Math.min(Math.max(next, 0), 100));
  }

  private updateFromPointer(event: PointerEvent): void {
    const stage = event.currentTarget;

    if (!(stage instanceof HTMLElement)) {
      return;
    }

    const rect = stage.getBoundingClientRect();

    if (!rect.width || !rect.height) {
      return;
    }

    const ratio =
      this.orientation() === 'vertical'
        ? (event.clientY - rect.top) / rect.height
        : (event.clientX - rect.left) / rect.width;

    const next = Number(Math.min(Math.max(ratio * 100, 4), 96).toFixed(1));

    this.updateValue(next);
  }

  private updateValue(next: number): void {
    if (this.formValue() !== undefined && next !== this.clampedValue()) {
      this.formValue.set(next);
      this.onChange(next);
    }
    this.value.set(next);
  }
}
