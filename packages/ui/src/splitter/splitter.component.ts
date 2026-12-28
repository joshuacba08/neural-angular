import {
  Component,
  computed,
  ElementRef,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { keepTouch } from '../drag/keep-touch.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { isRtl, logicalKey } from '../overlay/direction.js';
import type { NSplitterLayout, NSplitterResizeEvent } from './splitter.types.js';

/**
 * Two resizable panes. Mark them with `nSplitterFirst` and `nSplitterSecond`.
 */
@Component({
  selector: 'n-splitter',
  standalone: true,
  template: `
    <div
      #container
      class="n-splitter"
      [class.n-splitter--horizontal]="layout() === 'horizontal'"
      [class.n-splitter--vertical]="layout() === 'vertical'"
      [class.n-splitter--dragging]="dragging()"
    >
      <div
        class="n-splitter__panel n-splitter__panel--first"
        [style.flex-basis.%]="clampedSize()"
      >
        <ng-content select="[nSplitterFirst]" />
      </div>

      <div
        class="n-splitter__gutter"
        [style.flex-basis.px]="gutterSize()"
        role="separator"
        tabindex="0"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-orientation]="layout() === 'horizontal' ? 'vertical' : 'horizontal'"
        [attr.aria-valuemin]="minSize()"
        [attr.aria-valuemax]="maxSize()"
        [attr.aria-valuenow]="Math.round(clampedSize())"
        (pointerdown)="onPointerDown($event)"
        (pointermove)="onPointerMove($event)"
        (touchmove)="onTouchMove($event)"
        (pointerup)="onPointerUp($event)"
        (pointercancel)="onPointerUp($event)"
        (lostpointercapture)="onPointerUp($event)"
        (keydown)="onKeyDown($event)"
      >
        <span class="n-splitter__handle" aria-hidden="true"></span>
      </div>

      <div class="n-splitter__panel n-splitter__panel--second">
        <ng-content select="[nSplitterSecond]" />
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }

      .n-splitter {
        display: flex;
        width: 100%;
        height: 100%;
        min-height: 180px;
        overflow: hidden;
        border: 1px solid var(--n-border-1);
        border-radius: var(--n-radius-lg);
        background: var(--n-surface-1);
      }

      .n-splitter--horizontal {
        flex-direction: row;
      }

      .n-splitter--vertical {
        flex-direction: column;
      }

      .n-splitter--dragging {
        user-select: none;
      }

      .n-splitter__panel {
        min-width: 0;
        min-height: 0;
        overflow: auto;
      }

      .n-splitter__panel--first {
        flex-shrink: 0;
      }

      .n-splitter__panel--second {
        flex: 1 1 0;
      }

      .n-splitter__gutter {
        position: relative;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--n-border-1);
        touch-action: none;
        transition: background-color var(--n-transition-fast);
      }

      /* Larger touch area that does not change the layout. */
      .n-splitter__gutter::after {
        content: '';
        position: absolute;
        inset: min(0px, calc((100% - var(--n-touch-target, 0px) / 2) / 2));
      }

      .n-splitter--horizontal > .n-splitter__gutter {
        cursor: col-resize;
      }

      .n-splitter--vertical > .n-splitter__gutter {
        cursor: row-resize;
      }

      .n-splitter__gutter:focus-visible,
      .n-splitter--dragging > .n-splitter__gutter {
        background: color-mix(in srgb, var(--n-color-primary-bright) 55%, transparent);
        outline: none;
      }

      @media (hover: hover) {
        .n-splitter__gutter:hover {
          background: color-mix(in srgb, var(--n-color-primary-bright) 55%, transparent);
          outline: none;
        }
      }

      .n-splitter__handle {
        border-radius: var(--n-radius-full);
        background: var(--n-text-3);
        opacity: 0.65;
        pointer-events: none;
        transition: opacity var(--n-transition-fast);
      }

      .n-splitter--horizontal > .n-splitter__gutter > .n-splitter__handle {
        width: 3px;
        height: 28px;
      }

      .n-splitter--vertical > .n-splitter__gutter > .n-splitter__handle {
        width: 28px;
        height: 3px;
      }

      .n-splitter__gutter:focus-visible .n-splitter__handle,
      .n-splitter--dragging > .n-splitter__gutter > .n-splitter__handle {
        opacity: 1;
        background: #fff;
      }

      @media (hover: hover) {
        .n-splitter__gutter:hover .n-splitter__handle {
          opacity: 1;
          background: #fff;
        }
      }

      @media (forced-colors: active) {
        .n-splitter__gutter .n-splitter__handle {
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NSplitter {
  protected readonly t = injectNeuralMessages();
  protected readonly Math = Math;

  /** Split axis and gutter cursor direction. */
  readonly layout = input<NSplitterLayout>('horizontal');
  /** Two-way bound percentage size of the first pane. */
  readonly size = model(50);
  /** Smallest size of the first pane, as a percentage. */
  readonly minSize = input(15, { transform: numberAttribute });
  /** Largest size of the first pane, as a percentage. */
  readonly maxSize = input(85, { transform: numberAttribute });
  /** Interactive drag handle thickness in pixels. */
  readonly gutterSize = input(6, { transform: numberAttribute });
  /** Percentage increment when resizing with keyboard arrows. */
  readonly step = input(5, { transform: numberAttribute });

  /** Accessible name of the handle between the panes. */
  readonly ariaLabel = input(this.t.resizePanes);

  /** Emits { sizes: [first, second] } after drag or keyboard resize. */
  readonly resizeEnd = output<NSplitterResizeEvent>();

  readonly dragging = signal(false);
  readonly clampedSize = computed(() =>
    Math.max(this.minSize(), Math.min(this.maxSize(), this.size())),
  );

  private readonly container = viewChild.required<ElementRef<HTMLElement>>('container');

  onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || this.dragging()) {
      return;
    }
    event.preventDefault();
    const target = event.currentTarget as HTMLElement | null;
    target?.setPointerCapture?.(event.pointerId);
    this.dragging.set(true);
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.dragging()) {
      return;
    }

    const container = this.container().nativeElement;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const fromStart = isRtl(container)
      ? rect.right - event.clientX
      : event.clientX - rect.left;
    const rawPct =
      this.layout() === 'horizontal'
        ? (fromStart / rect.width) * 100
        : ((event.clientY - rect.top) / rect.height) * 100;

    const clamped = Math.max(this.minSize(), Math.min(this.maxSize(), rawPct));
    this.size.set(Math.round(clamped * 10) / 10);
  }

  protected onTouchMove(event: TouchEvent): void {
    if (this.dragging()) keepTouch(event);
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.dragging()) {
      return;
    }

    const target = event.currentTarget as HTMLElement | null;
    this.dragging.set(false);
    if (target?.hasPointerCapture?.(event.pointerId)) {
      target.releasePointerCapture(event.pointerId);
    }
    const first = this.clampedSize();
    this.resizeEnd.emit({ sizes: [first, Math.round((100 - first) * 10) / 10] });
  }

  onKeyDown(event: KeyboardEvent): void {
    const isHorizontal = this.layout() === 'horizontal';
    const container = this.container().nativeElement;
    const key = logicalKey(event, container);
    const delta = this.step();
    let next: number | null = null;

    if ((isHorizontal && key === 'ArrowLeft') || (!isHorizontal && key === 'ArrowUp')) {
      next = this.clampedSize() - delta;
    } else if (
      (isHorizontal && key === 'ArrowRight') ||
      (!isHorizontal && key === 'ArrowDown')
    ) {
      next = this.clampedSize() + delta;
    } else if (event.key === 'Home') {
      next = this.minSize();
    } else if (event.key === 'End') {
      next = this.maxSize();
    }

    if (next === null) {
      return;
    }

    event.preventDefault();
    const clamped = Math.max(this.minSize(), Math.min(this.maxSize(), next));
    this.size.set(clamped);
    this.resizeEnd.emit({ sizes: [clamped, Math.round((100 - clamped) * 10) / 10] });
  }
}
