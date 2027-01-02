import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  getShapeDefinition,
  getShapePath,
  snapPositionToGrid,
  type NFlowPoint,
  type NFlowQuickAddItem,
  type NFlowRect,
} from '@neuralangular/angular-flow/core';

import { NFlowStore } from '../../store/flow.store.js';
import { focusCanvas } from '../../utils/focus.js';
import { keepTouch } from '../../utils/touch.js';

/** Under this, in pixels, it is a click and the node takes its own size. */
const MIN_DRAG = 8;

/** Covers the canvas while people draw a node on it. */
@Component({
  selector: 'n-flow-draw-layer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-draw-layer',
    '(pointerdown)': 'onDown($event)',
    '(pointermove)': 'onMove($event)',
    '(pointerup)': 'onUp($event)',
    '(pointercancel)': 'area.set(null)',
    '(touchmove)': 'keepTouch($event)',
  },
  template: `
    @if (preview(); as shape) {
      <svg width="100%" height="100%" aria-hidden="true">
        <g [attr.transform]="shape.transform">
          <path [attr.d]="shape.path" />
          <path [attr.d]="shape.details" fill="none" />
        </g>
      </svg>
    }
  `,
})
export class NFlowDrawLayerComponent {
  private readonly store = inject(NFlowStore);
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly keepTouch = keepTouch;

  readonly item = input.required<NFlowQuickAddItem>();

  private start: NFlowPoint | null = null;
  /** What people have drawn, in coordinates of the graph. */
  protected readonly area = signal<NFlowRect | null>(null);

  protected readonly preview = computed(() => {
    const area = this.area();
    if (!area) {
      return null;
    }
    const { x, y, zoom } = this.store.viewport();
    const size = { width: area.width * zoom, height: area.height * zoom };
    const item = this.item();
    return {
      ...getShapePath(
        getShapeDefinition(
          item.type === 'shape' ? item.appearance?.shape : 'rounded',
          this.store.shapes(),
        ),
        size,
      ),
      transform: `translate(${area.x * zoom + x} ${area.y * zoom + y})`,
    };
  });

  protected onDown(event: PointerEvent): void {
    // The middle button still moves the canvas.
    if (event.button !== 0) {
      return;
    }
    event.stopPropagation();
    this.store.measureContainer();
    this.start = { x: event.clientX, y: event.clientY };
    this.host.setPointerCapture(event.pointerId);
  }

  protected onMove(event: PointerEvent): void {
    if (this.start) {
      this.area.set(this.getArea(this.start, event));
    }
  }

  protected onUp(event: PointerEvent): void {
    const { start } = this;
    if (!start) {
      return;
    }
    this.start = null;
    const area = this.getArea(start, event);
    this.area.set(null);
    this.store.stopDrawing();
    this.store.insertItem(
      this.item(),
      area
        ? {
            position: {
              x: area.x + area.width / 2,
              y: area.y + area.height / 2,
            },
            size: { width: area.width, height: area.height },
          }
        : {
            position: this.store.screenToFlowPosition({
              x: event.clientX,
              y: event.clientY,
            }),
          },
    );
    focusCanvas(this.host);
  }

  private getArea(start: NFlowPoint, event: PointerEvent): NFlowRect | null {
    const end = { x: event.clientX, y: event.clientY };
    if (Math.hypot(end.x - start.x, end.y - start.y) < MIN_DRAG) {
      return null;
    }
    const toGraph = (point: NFlowPoint) => {
      const flow = this.store.screenToFlowPosition(point);
      return this.store.snapToGrid()
        ? snapPositionToGrid(flow, this.store.snapGrid())
        : flow;
    };
    const a = toGraph(start);
    const b = toGraph(end);
    let width = Math.max(24, Math.abs(b.x - a.x));
    let height = Math.max(24, Math.abs(b.y - a.y));
    if (event.shiftKey) {
      width = height = Math.max(width, height);
    }
    return {
      x: b.x < a.x ? a.x - width : a.x,
      y: b.y < a.y ? a.y - height : a.y,
      width,
      height,
    };
  }
}
