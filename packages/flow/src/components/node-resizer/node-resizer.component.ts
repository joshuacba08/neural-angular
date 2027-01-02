import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  output,
} from '@angular/core';
import {
  clamp,
  getNodeDimensions,
  type NFlowRect,
} from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import { N_FLOW_NODE_CONTEXT, N_FLOW_NODE_HOST } from '../../tokens.js';
import { keepTouch } from '../../utils/touch.js';

type ResizeDirection = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

/** Adds drag handles for changing the dimensions of the surrounding node. */
@Component({
  selector: 'n-flow-node-resizer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-resizer',
    '[class.nf-resizer--visible]': 'visible()',
    'data-nf-nodrag': 'true',
    '(touchmove)': 'onTouchMove($event)',
  },
  template: `
    @if (visible()) {
      <div class="nf-resizer__frame" aria-hidden="true"></div>

      @if (showEdges()) {
        <div
          class="nf-resizer__edge nf-resizer__edge--n"
          (pointerdown)="onResizeStart($event, 'n')"
          (pointermove)="onResizeMove($event)"
          (pointerup)="onResizeEnd($event)"
          (pointercancel)="onResizeEnd($event)"
        ></div>
        <div
          class="nf-resizer__edge nf-resizer__edge--e"
          (pointerdown)="onResizeStart($event, 'e')"
          (pointermove)="onResizeMove($event)"
          (pointerup)="onResizeEnd($event)"
          (pointercancel)="onResizeEnd($event)"
        ></div>
        <div
          class="nf-resizer__edge nf-resizer__edge--s"
          (pointerdown)="onResizeStart($event, 's')"
          (pointermove)="onResizeMove($event)"
          (pointerup)="onResizeEnd($event)"
          (pointercancel)="onResizeEnd($event)"
        ></div>
        <div
          class="nf-resizer__edge nf-resizer__edge--w"
          (pointerdown)="onResizeStart($event, 'w')"
          (pointermove)="onResizeMove($event)"
          (pointerup)="onResizeEnd($event)"
          (pointercancel)="onResizeEnd($event)"
        ></div>
      }

      @for (corner of corners; track corner) {
        <button
          type="button"
          class="nf-resizer__handle"
          [class]="'nf-resizer__handle nf-resizer__handle--' + corner"
          [attr.aria-label]="t.resizeNode(corner)"
          (keydown)="onKeyDown($event, corner)"
          (pointerdown)="onResizeStart($event, corner)"
          (pointermove)="onResizeMove($event)"
          (pointerup)="onResizeEnd($event)"
          (pointercancel)="onResizeEnd($event)"
        ></button>
      }
    }
  `,
})
export class NFlowNodeResizerComponent {
  private readonly store = inject(NFlowStore);
  protected readonly t = injectNFlowMessages();
  private readonly nodeCtx = inject(N_FLOW_NODE_CONTEXT, { optional: true });
  private readonly nodeHost = inject(N_FLOW_NODE_HOST, { optional: true });
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Overrides visibility. When omitted, visibility follows node selection. */
  readonly isVisible = input<boolean | undefined>(undefined);
  /** Minimum node width allowed during resizing. */
  readonly minWidth = input(140, { transform: numberAttribute });
  /** Minimum node height allowed during resizing. */
  readonly minHeight = input(64, { transform: numberAttribute });
  /** Maximum node width allowed during resizing. */
  readonly maxWidth = input(960, { transform: numberAttribute });
  /** Maximum node height allowed during resizing. */
  readonly maxHeight = input(720, { transform: numberAttribute });
  /** Preserves the initial width-to-height ratio during resizing. */
  readonly keepAspectRatio = input(false, { transform: booleanAttribute });
  /** Adds side handles alongside the corner resize handles. */
  readonly showEdges = input(true, { transform: booleanAttribute });

  /** Emits the initial node bounds when a resize gesture starts. */
  readonly resizeStart = output<NFlowRect>();
  /** Emits updated node bounds while a resize handle moves. */
  readonly resize = output<NFlowRect>();
  /** Emits the final node bounds when resizing ends. */
  readonly resizeEnd = output<NFlowRect>();

  protected readonly corners = ['nw', 'ne', 'se', 'sw'] as const;

  protected readonly visible = computed(() => {
    if (!this.store.interactive()) {
      return false;
    }
    const node = this.nodeCtx?.node();
    if (node?.resizable === false) {
      return false;
    }
    const explicit = this.isVisible();
    return explicit !== undefined ? explicit : Boolean(this.nodeCtx?.selected());
  });

  private activePointerId: number | null = null;
  private activeDirection: ResizeDirection | null = null;
  private activeTargetEl: HTMLElement | null = null;
  private startClient = { x: 0, y: 0 };
  private startRect: NFlowRect = { x: 0, y: 0, width: 220, height: 84 };
  private lastRect: NFlowRect = { x: 0, y: 0, width: 220, height: 84 };
  private hasResized = false;

  private currentRect(): NFlowRect | null {
    const node = this.nodeCtx?.node();
    if (!node) {
      return null;
    }
    const { width, height } = getNodeDimensions(
      node,
      this.store.nodeMeasurements(),
    );
    return { x: node.position.x, y: node.position.y, width, height };
  }

  /** The arrow keys move the corner that has the focus. */
  protected onKeyDown(event: KeyboardEvent, direction: ResizeDirection): void {
    const [x, y] =
      {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }[event.key] ?? [];
    const start = this.currentRect();
    if (x === undefined || y === undefined || !start || !this.nodeHost) {
      return;
    }
    event.preventDefault();
    const [gridX, gridY] = this.store.snapGrid();
    const step = event.shiftKey ? 4 : 16;
    const snap = this.store.snapToGrid();
    // Holding the key is one step to undo.
    if (!event.repeat) {
      this.store.recordHistorySnapshot();
    }
    this.resizeStart.emit(start);
    this.resizeTo(
      direction,
      start,
      x * (snap ? gridX : step),
      y * (snap ? gridY : step),
      y !== 0,
    );
    this.resizeEnd.emit(this.lastRect);
  }

  private resizeTo(
    direction: ResizeDirection,
    start: NFlowRect,
    dx: number,
    dy: number,
    byHeight = direction === 'n' || direction === 's',
  ): void {
    const right = start.x + start.width;
    const bottom = start.y + start.height;
    const minW = this.minWidth();
    const maxW = Math.max(minW, this.maxWidth());
    const minH = this.minHeight();
    const maxH = Math.max(minH, this.maxHeight());
    const west = direction.includes('w');
    const north = direction.includes('n');

    let width = start.width;
    let height = start.height;
    if (west || direction.includes('e')) {
      width += west ? -dx : dx;
    }
    if (north || direction.includes('s')) {
      height += north ? -dy : dy;
    }

    if (this.store.snapToGrid()) {
      // Only the side that moves goes to the grid. The other one stays.
      const [gridX, gridY] = this.store.snapGrid();
      if (width !== start.width) {
        width = west
          ? right - Math.round((right - width) / gridX) * gridX
          : Math.round((start.x + width) / gridX) * gridX - start.x;
      }
      if (height !== start.height) {
        height = north
          ? bottom - Math.round((bottom - height) / gridY) * gridY
          : Math.round((start.y + height) / gridY) * gridY - start.y;
      }
    }

    if (this.keepAspectRatio() && start.height > 0) {
      const ratio = start.width / start.height;
      const smallest = Math.max(minW, minH * ratio);
      width = clamp(
        byHeight ? height * ratio : width,
        smallest,
        Math.max(smallest, Math.min(maxW, maxH * ratio)),
      );
      height = width / ratio;
    } else {
      width = clamp(width, minW, maxW);
      height = clamp(height, minH, maxH);
    }

    width = Math.round(width);
    height = Math.round(height);
    this.lastRect = {
      x: west ? right - width : start.x,
      y: north ? bottom - height : start.y,
      width,
      height,
    };
    if (this.nodeHost) {
      this.store.resizeNode(this.nodeHost.nodeId, this.lastRect);
      this.resize.emit(this.lastRect);
    }
  }

  protected onResizeStart(
    event: PointerEvent,
    direction: ResizeDirection,
  ): void {
    const start = this.currentRect();
    if (event.button !== 0 || !this.nodeHost || !start) {
      return;
    }
    event.stopPropagation();
    event.preventDefault();

    this.hasResized = false;
    this.activePointerId = event.pointerId;
    this.activeDirection = direction;
    this.activeTargetEl = event.currentTarget as HTMLElement;
    this.startClient = { x: event.clientX, y: event.clientY };
    this.startRect = start;
    this.lastRect = { ...this.startRect };

    this.activeTargetEl.setPointerCapture?.(event.pointerId);
    this.resizeStart.emit(this.startRect);
  }

  protected onResizeMove(event: PointerEvent): void {
    if (
      this.activePointerId !== event.pointerId ||
      !this.activeDirection ||
      !this.nodeHost
    ) {
      return;
    }
    event.stopPropagation();

    const zoom = this.store.viewport().zoom || 1;
    const dx = (event.clientX - this.startClient.x) / zoom;
    const dy = (event.clientY - this.startClient.y) / zoom;

    if (!this.hasResized) {
      if (Math.hypot(dx, dy) * zoom < 2) {
        return;
      }
      this.hasResized = true;
      this.store.startGesture(() => {
        this.lastRect = { ...this.startRect };
        this.finishResize(event.pointerId);
      });
    }
    this.resizeTo(this.activeDirection, this.startRect, dx, dy);
  }

  protected onTouchMove(event: TouchEvent): void {
    if (this.activePointerId !== null) keepTouch(event);
  }

  protected onResizeEnd(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    this.finishResize(event.pointerId);
  }

  private finishResize(pointerId: number): void {
    this.store.endGesture();
    const el = this.activeTargetEl ?? this.elementRef.nativeElement;
    try {
      el.releasePointerCapture?.(pointerId);
    } catch {
      // Ignore if capture already released.
    }
    this.activePointerId = null;
    this.activeDirection = null;
    this.activeTargetEl = null;
    this.resizeEnd.emit(this.lastRect);
  }
}
