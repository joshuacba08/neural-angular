import {
  Component,
  computed,
  ElementRef,
  HostListener,
  input,
  numberAttribute,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';

/** Two resizable panels. Mark them with `panelFirst` and `panelSecond`. */
@Component({
  selector: 'n-split-view',
  standalone: true,
  template: `
    <div
      class="n-split-view"
      [class.n-split-view--vertical]="direction() === 'vertical'"
      [class.n-split-view--horizontal]="direction() === 'horizontal'"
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
        (mousedown)="onMouseDown($event)"
        (touchstart)="onTouchStart($event)"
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

      .n-split-view--horizontal .n-split-view__panel--first,
      .n-split-view--horizontal .n-split-view__panel--second {
        min-width: 80px;
      }

      .n-split-view--vertical .n-split-view__panel--first,
      .n-split-view--vertical .n-split-view__panel--second {
        min-height: 80px;
      }

      .n-split-view__panel--second {
        flex: 1;
        min-width: 0;
        min-height: 0;
      }

      .n-split-view__gutter {
        flex-shrink: 0;
        background: var(--n-border-1, rgba(255, 255, 255, 0.08));
        transition: background var(--n-transition-fast, 120ms);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10;
      }

      .n-split-view--horizontal > .n-split-view__gutter {
        width: 4px;
        cursor: col-resize;
      }

      .n-split-view--vertical > .n-split-view__gutter {
        height: 4px;
        cursor: row-resize;
      }

      .n-split-view__gutter:hover,
      .n-split-view__gutter--active {
        background: rgba(66, 133, 244, 0.35) !important;
      }

      .n-split-view__gutter-handle {
        border-radius: 99px;
        background: rgb(var(--n-ink) / 0.12);
        pointer-events: none;
      }

      .n-split-view--horizontal .n-split-view__gutter-handle {
        width: 4px;
        height: 24px;
      }

      .n-split-view--vertical .n-split-view__gutter-handle {
        width: 24px;
        height: 4px;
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

  private readonly container = viewChild.required<ElementRef<HTMLElement>>('container');

  ngOnInit(): void {
    this.splitSize.set(this.initialSize());
  }

  onMouseDown(event: MouseEvent): void {
    event.preventDefault();
    this.startDrag();
  }

  onTouchStart(event: TouchEvent): void {
    this.startDrag();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const horizontal = this.direction() === 'horizontal';
    const step = event.shiftKey ? 10 : 2;
    switch (event.key) {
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

  private startDrag(): void {
    this.dragging.set(true);
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    if (!this.dragging()) return;
    this.updateSplit(event.clientX, event.clientY);
  }

  @HostListener('document:touchmove', ['$event'])
  onTouchMove(event: TouchEvent): void {
    if (!this.dragging()) return;
    const touch = event.touches[0];
    if (touch) {
      this.updateSplit(touch.clientX, touch.clientY);
    }
  }

  @HostListener('document:mouseup')
  @HostListener('document:touchend')
  onDragEnd(): void {
    this.dragging.set(false);
  }

  private updateSplit(clientX: number, clientY: number): void {
    const containerEl = this.container().nativeElement;
    const rect = containerEl.getBoundingClientRect();

    let pct = 50;
    if (this.direction() === 'horizontal') {
      const offset = clientX - rect.left;
      pct = (offset / rect.width) * 100;
    } else {
      const offset = clientY - rect.top;
      pct = (offset / rect.height) * 100;
    }

    this.setSize(pct);
  }
}
