import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import {
  getNodeDimensions,
  getShapeGeometry,
  type NFlowNode,
  type NFlowPanelPosition,
  type NFlowPoint,
  type NFlowRect,
} from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import { keepTouch } from '../../utils/touch.js';

/** Shows an overview of the graph and the current viewport. */
@Component({
  selector: 'n-flow-minimap',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-minimap',
    '[class]': '"nf-minimap nf-panel--" + position()',
    '[class.nf-minimap--interactive]': 'pannable()',
    '[class.nf-minimap--panning]': 'frozenBounds() !== null',
    'data-nf-nodrag': 'true',
    role: 'img',
    '[attr.aria-label]': 't.minimap',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(touchmove)': 'onTouchMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerUp($event)',
  },
  template: `
    <svg
      class="nf-minimap__svg"
      [attr.width]="width()"
      [attr.height]="height()"
      [attr.viewBox]="viewBox()"
    >
      @for (item of nodeRects(); track item.id) {
        @if (item.path) {
          <path
            class="nf-minimap__node"
            [class.nf-minimap__node--selected]="item.selected"
            [attr.transform]="'translate(' + item.x + ' ' + item.y + ')'"
            [attr.d]="item.path"
            [attr.fill]="item.fill"
          />
        } @else {
          <rect
            class="nf-minimap__node"
            [class.nf-minimap__node--selected]="item.selected"
            [attr.x]="item.x"
            [attr.y]="item.y"
            [attr.width]="item.width"
            [attr.height]="item.height"
            [attr.rx]="nodeBorderRadius()"
            [attr.fill]="item.fill"
          />
        }
      }

      @if (viewportRect(); as vp) {
        <rect
          class="nf-minimap__viewport"
          [attr.x]="vp.x"
          [attr.y]="vp.y"
          [attr.width]="vp.width"
          [attr.height]="vp.height"
          rx="8"
        />
      }
    </svg>
  `,
})
export class NFlowMiniMapComponent {
  private readonly store = inject(NFlowStore);
  protected readonly t = injectNFlowMessages();
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Anchor point for this panel within the viewport. */
  readonly position = input<NFlowPanelPosition>('bottom-right');
  /** Width of the minimap in CSS pixels. */
  readonly width = input(184, { transform: numberAttribute });
  /** Height of the minimap in CSS pixels. */
  readonly height = input(116, { transform: numberAttribute });
  /** Corner radius of node rectangles in the minimap. */
  readonly nodeBorderRadius = input(8, { transform: numberAttribute });
  /** Lets users move the main viewport through the minimap. */
  readonly pannable = input(true, { transform: booleanAttribute });
  /** Returns the minimap fill color for a given node. */
  readonly nodeColor = input<((node: NFlowNode) => string) | undefined>(
    undefined,
  );

  private activePointerId: number | null = null;
  /** The map does not change scale under the pointer that moves the view. */
  protected readonly frozenBounds = signal<NFlowRect | null>(null);
  /** From the center of the view to where the pointer took it. */
  private grabOffset: NFlowPoint = { x: 0, y: 0 };

  protected readonly nodeRects = computed(() => {
    const measured = this.store.nodeMeasurements();
    const absMap = this.store.absolutePositions();
    const colorFn = this.nodeColor();
    const shapes = this.store.shapes();
    return this.store.visibleNodes().map((node) => {
      const abs = absMap.get(node.id) ?? node.position;
      const dims = getNodeDimensions(node, measured);
      const geometry =
        node.type === 'shape' ? getShapeGeometry(node, dims, shapes) : undefined;
      return {
        path: geometry?.path,
        id: node.id,
        x: abs.x,
        y: abs.y,
        width: dims.width,
        height: dims.height,
        selected: Boolean(node.selected),
        fill: colorFn
          ? colorFn(node)
          : geometry
            ? geometry.color
            : node.type === 'group' || node.lanes
              ? 'var(--nf-minimap-group, rgba(138, 180, 248, 0.12))'
              : node.selected
                ? 'var(--nf-minimap-node-selected, #669df6)'
                : 'var(--nf-minimap-node, rgba(138, 180, 248, 0.34))',
      };
    });
  });

  protected readonly viewportRect = computed<NFlowRect | null>(() => {
    const size = this.store.containerSize();
    const vp = this.store.viewport();
    if (size.width <= 0 || size.height <= 0 || vp.zoom <= 0) {
      return null;
    }
    return {
      x: -vp.x / vp.zoom,
      y: -vp.y / vp.zoom,
      width: size.width / vp.zoom,
      height: size.height / vp.zoom,
    };
  });

  protected readonly mapBounds = computed<NFlowRect>(() => {
    const frozen = this.frozenBounds();
    if (frozen) {
      return frozen;
    }
    const nodesBounds = this.store.nodesBounds();
    const vp = this.viewportRect();

    let minX = nodesBounds.width > 0 ? nodesBounds.x : 0;
    let minY = nodesBounds.height > 0 ? nodesBounds.y : 0;
    let maxX = nodesBounds.width > 0 ? nodesBounds.x + nodesBounds.width : 800;
    let maxY =
      nodesBounds.height > 0 ? nodesBounds.y + nodesBounds.height : 500;

    if (vp) {
      minX = Math.min(minX, vp.x);
      minY = Math.min(minY, vp.y);
      maxX = Math.max(maxX, vp.x + vp.width);
      maxY = Math.max(maxY, vp.y + vp.height);
    }

    const padX = Math.max(80, (maxX - minX) * 0.12);
    const padY = Math.max(60, (maxY - minY) * 0.12);

    return {
      x: minX - padX,
      y: minY - padY,
      width: Math.max(100, maxX - minX + padX * 2),
      height: Math.max(80, maxY - minY + padY * 2),
    };
  });

  protected readonly viewBox = computed(() => {
    const b = this.mapBounds();
    return `${b.x} ${b.y} ${b.width} ${b.height}`;
  });

  protected onPointerDown(event: PointerEvent): void {
    event.stopPropagation();
    if (event.button !== 0 || !this.pannable()) {
      return;
    }
    this.activePointerId = event.pointerId;
    this.elementRef.nativeElement.setPointerCapture?.(event.pointerId);
    this.frozenBounds.set(this.mapBounds());

    // Taking the view moves it from there. Anywhere else, the view goes there.
    const point = this.toFlowPoint(event);
    const view = this.viewportRect();
    const inside =
      point &&
      view &&
      point.x >= view.x &&
      point.x <= view.x + view.width &&
      point.y >= view.y &&
      point.y <= view.y + view.height;
    this.grabOffset = inside
      ? {
          x: point.x - (view.x + view.width / 2),
          y: point.y - (view.y + view.height / 2),
        }
      : { x: 0, y: 0 };
    this.moveViewport(event);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    this.moveViewport(event);
  }

  protected onTouchMove(event: TouchEvent): void {
    if (this.activePointerId !== null) keepTouch(event);
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }
    this.activePointerId = null;
    this.frozenBounds.set(null);
    try {
      this.elementRef.nativeElement.releasePointerCapture?.(event.pointerId);
    } catch {
      // Ignore if pointer capture already released.
    }
  }

  private toFlowPoint(event: PointerEvent): NFlowPoint | null {
    const rect = this.elementRef.nativeElement
      .querySelector('svg')
      ?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return null;
    }

    const bounds = this.mapBounds();
    const scale = Math.min(
      rect.width / bounds.width,
      rect.height / bounds.height,
    );
    const renderedWidth = bounds.width * scale;
    const renderedHeight = bounds.height * scale;
    const offsetX = (rect.width - renderedWidth) / 2;
    const offsetY = (rect.height - renderedHeight) / 2;

    return {
      x: bounds.x + (event.clientX - rect.left - offsetX) / scale,
      y: bounds.y + (event.clientY - rect.top - offsetY) / scale,
    };
  }

  private moveViewport(event: PointerEvent): void {
    const point = this.toFlowPoint(event);
    if (!point) {
      return;
    }
    const container = this.store.containerSize();
    const zoom = this.store.viewport().zoom;

    this.store.setViewport({
      x: container.width / 2 - (point.x - this.grabOffset.x) * zoom,
      y: container.height / 2 - (point.y - this.grabOffset.y) * zoom,
      zoom,
    });
  }
}
