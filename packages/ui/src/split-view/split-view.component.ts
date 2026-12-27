import {
  Component,
  computed,
  ElementRef,
  input,
  numberAttribute,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';

import { keepTouch } from '../drag/keep-touch.js';
import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { isRtl, logicalKey } from '../overlay/direction.js';

/** Two resizable panels. Mark them with `panelFirst` and `panelSecond`. */
@Component({
  selector: 'n-split-view',
  standalone: true,
  template: `
    <div
      class="n-split-view"
      [class.n-split-view--vertical]="direction() === 'vertical'"
      [class.n-split-view--horizontal]="direction() === 'horizontal'"
      [class.n-split-view--dragging]="dragging()"
      #container
    >
      <div
        class="n-split-view__panel n-split-view__panel--first"
        [style.flex-basis.%]="splitSize()"
      >
        <ng-content select="[panelFirst]" />
      </div>

      <div
        class="n-split-view__gutter"
        [class.n-split-view__gutter--active]="dragging()"
        role="separator"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-orientation]="direction() === 'horizontal' ? 'vertical' : 'horizontal'"
        [attr.aria-valuemin]="minSize()"
        [attr.aria-valuemax]="maxSize()"
        [attr.aria-valuenow]="roundedSize()"
        tabindex="0"
        (keydown)="onKeydown($event)"
        (pointerdown)="onPointerDown($event)"
        (pointermove)="onPointerMove($event)"
        (touchmove)="onTouchMove($event)"
        (pointerup)="stopDragging()"
        (pointercancel)="stopDragging()"
        (lostpointercapture)="stopDragging()"
      >
        <div class="n-split-view__gutter-handle"></div>
      </div>

      <div class="n-split-view__panel n-split-view__panel--second">
        <ng-content select="[panelSecond]" />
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

      .n-split-view {
        display: flex;
        width: 100%;
        height: 100%;
        overflow: hidden;
      }

      .n-split-view--dragging {
        user-select: none;
      }

      .n-split-view--horizontal {
        flex-direction: row;
      }

      .n-split-view--vertical {
        flex-direction: column;
      }

      .n-split-view__panel {
        overflow: hidden;
        position: relative;
      }

      .n-split-view__panel--first {
        flex-shrink: 0;
      }

      .n-split-view--horizontal > .n-split-view__panel {
        min-width: 80px;
      }

      .n-split-view--vertical > .n-split-view__panel {
        min-height: 80px;
      }

      .n-split-view__panel--second {
        flex: 1;
      }

      .n-split-view__gutter {
        flex-shrink: 0;
        background: var(--n-border-1, rgba(255, 255, 255, 0.08));
        transition: background var(--n-transition-fast, 120ms);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10;
        touch-action: none;
        position: relative;
      }

      /* Larger touch area that does not change the layout. */
      .n-split-view__gutter::after {
        content: '';
        position: absolute;
        inset: min(0px, calc((100% - var(--n-touch-target, 0px) / 2) / 2));
      }

      .n-split-view--horizontal > .n-split-view__gutter {
        width: 4px;
        cursor: col-resize;
      }

      .n-split-view--vertical > .n-split-view__gutter {
        height: 4px;
        cursor: row-resize;
      }

      .n-split-view__gutter:focus-visible {
        background: var(--n-color-primary-bright);
        outline: none;
      }

      .n-split-view__gutter--active {
        background: color-mix(in srgb, var(--n-color-primary) 35%, transparent) !important;
      }

      @media (hover: hover) {
        .n-split-view__gutter:hover {
          background: color-mix(in srgb, var(--n-color-primary) 35%, transparent) !important;
        }
      }

      .n-split-view__gutter-handle {
        border-radius: 99px;
        background: rgb(var(--n-ink) / 0.12);
        pointer-events: none;
      }

      .n-split-view--horizontal > .n-split-view__gutter > .n-split-view__gutter-handle {
        width: 4px;
        height: 24px;
      }

      .n-split-view--vertical > .n-split-view__gutter > .n-split-view__gutter-handle {
        width: 24px;
        height: 4px;
      }

      @media (forced-colors: active) {
        .n-split-view__gutter-handle {
          background: CanvasText;
        }
      }
    `,
  ],
})
export class NSplitView implements OnInit {
  protected readonly t = injectNeuralMessages();
  /** Whether the panels sit side by side or stacked. */
  readonly direction = input<'horizontal' | 'vertical'>('horizontal');
  /** Initial size of the first panel, as a percentage. */
  readonly initialSize = input(50, { transform: numberAttribute });
  /** Smallest size of the first panel, as a percentage. */
  readonly minSize = input(15, { transform: numberAttribute });
  /** Largest size of the first panel, as a percentage. */
  readonly maxSize = input(85, { transform: numberAttribute });

  /** Accessible name for screen readers. */
  readonly ariaLabel = input(this.t.resizePanels);

  readonly splitSize = signal(50);
  protected readonly roundedSize = computed(() => Math.round(this.splitSize()));
  readonly dragging = signal(false);
  private activePointer: number | null = null;

  private readonly container = viewChild.required<ElementRef<HTMLElement>>('container');

  ngOnInit(): void {
    this.splitSize.set(this.initialSize());
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.activePointer !== null || event.button !== 0) return;
    const gutter = event.currentTarget as HTMLElement;
    this.activePointer = event.pointerId;
    gutter.setPointerCapture(event.pointerId);
    event.preventDefault();
    this.dragging.set(true);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (event.pointerId !== this.activePointer) return;
    this.updateSplit(event.clientX, event.clientY);
  }

  protected onTouchMove(event: TouchEvent): void {
    if (this.dragging()) keepTouch(event);
  }

  protected stopDragging(): void {
    this.activePointer = null;
    this.dragging.set(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const horizontal = this.direction() === 'horizontal';
    const step = event.shiftKey ? 10 : 2;
    switch (logicalKey(event, this.container().nativeElement)) {
      case horizontal ? 'ArrowLeft' : 'ArrowUp':
        this.setSize(this.splitSize() - step);
        break;
      case horizontal ? 'ArrowRight' : 'ArrowDown':
        this.setSize(this.splitSize() + step);
        break;
      case 'Home':
        this.setSize(this.minSize());
        break;
      case 'End':
        this.setSize(this.maxSize());
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  private setSize(percent: number): void {
    this.splitSize.set(
      Math.max(this.minSize(), Math.min(this.maxSize(), percent)),
    );
  }

  private updateSplit(clientX: number, clientY: number): void {
    const containerEl = this.container().nativeElement;
    const rect = containerEl.getBoundingClientRect();

    let pct = 50;
    if (this.direction() === 'horizontal') {
      const offset = isRtl(containerEl)
        ? rect.right - clientX
        : clientX - rect.left;
      pct = (offset / rect.width) * 100;
    } else {
      const offset = clientY - rect.top;
      pct = (offset / rect.height) * 100;
    }

    this.setSize(pct);
  }
}
