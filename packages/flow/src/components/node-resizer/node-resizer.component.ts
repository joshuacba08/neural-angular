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
  getNodeDimensions,
  snapPositionToGrid,
  type NFlowRect,
} from '@neuralangular/angular-flow/core';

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
          [attr.aria-label]="'Resize node ' + corner"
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

  protected readonly corners: readonly ResizeDirection[] = [
    'nw',
    'ne',
    'se',
    'sw',
  ];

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

  protected onResizeStart(
    event: PointerEvent,
    direction: ResizeDirection,
  ): void {
    if (event.button !== 0 || !this.nodeHost || !this.nodeCtx) {
      return;
    }
    event.stopPropagation();
    event.preventDefault();

    const node = this.nodeCtx.node();
    const dims = getNodeDimensions(node, this.store.nodeMeasurements());

    this.store.recordHistorySnapshot();
    this.activePointerId = event.pointerId;
    this.activeDirection = direction;
    this.activeTargetEl = event.currentTarget as HTMLElement;
    this.startClient = { x: event.clientX, y: event.clientY };
    this.startRect = {
      x: node.position.x,
      y: node.position.y,
      width: dims.width,
      height: dims.height,
    };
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

    const dir = this.activeDirection;
    const minW = this.minWidth();
    const maxW = this.maxWidth();
    const minH = this.minHeight();
    const maxH = this.maxHeight();

    let nextX = this.startRect.x;
    let nextY = this.startRect.y;
    let nextW = this.startRect.width;
    let nextH = this.startRect.height;

    if (dir.includes('e')) {
      nextW = Math.min(maxW, Math.max(minW, this.startRect.width + dx));
    }
    if (dir.includes('w')) {
      const clampedW = Math.min(maxW, Math.max(minW, this.startRect.width - dx));
      nextX = this.startRect.x + (this.startRect.width - clampedW);
      nextW = clampedW;
    }
    if (dir.includes('s')) {
      nextH = Math.min(maxH, Math.max(minH, this.startRect.height + dy));
    }
    if (dir.includes('n')) {
      const clampedH = Math.min(
        maxH,
        Math.max(minH, this.startRect.height - dy),
      );
      nextY = this.startRect.y + (this.startRect.height - clampedH);
      nextH = clampedH;
    }

    if (this.keepAspectRatio() && this.startRect.height > 0) {
      const ratio = this.startRect.width / this.startRect.height;
      if (dir === 'n' || dir === 's') {
        nextW = Math.min(maxW, Math.max(minW, nextH * ratio));
      } else {
        nextH = Math.min(maxH, Math.max(minH, nextW / ratio));
      }
    }

    if (this.store.snapToGrid()) {
      const grid = this.store.snapGrid();
      const snappedPos = snapPositionToGrid({ x: nextX, y: nextY }, grid);
      const snappedSize = snapPositionToGrid({ x: nextW, y: nextH }, grid);
      nextX = snappedPos.x;
      nextY = snappedPos.y;
      nextW = Math.max(minW, snappedSize.x);
      nextH = Math.max(minH, snappedSize.y);
    }

    this.lastRect = { x: nextX, y: nextY, width: nextW, height: nextH };
    this.store.resizeNode(this.nodeHost.nodeId, this.lastRect);
    this.resize.emit(this.lastRect);
  }

  protected onTouchMove(event: TouchEvent): void {
    if (this.activePointerId !== null) keepTouch(event);
  }

  protected onResizeEnd(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    const el = this.activeTargetEl ?? this.elementRef.nativeElement;
    try {
      el.releasePointerCapture?.(event.pointerId);
    } catch {
      // Ignore if capture already released.
    }
    this.activePointerId = null;
    this.activeDirection = null;
    this.activeTargetEl = null;
    this.resizeEnd.emit(this.lastRect);
  }
}
