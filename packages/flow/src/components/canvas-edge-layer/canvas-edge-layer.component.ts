import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  effect,
  inject,
  viewChild,
} from '@angular/core';

import {
  getMarkerShape,
  getPathDirections,
  type NFlowEdge,
  type NFlowPoint,
} from '@neuralangular/angular-flow/core';

import {
  NFlowStore,
  type NFlowResolvedEdge,
  type NFlowResolvedMarker,
} from '../../store/flow.store.js';

/** Paints edges on a shared canvas to reduce SVG element count in large graphs. */
@Component({
  selector: 'n-flow-canvas-edge-layer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-canvas-edge-layer',
    'aria-hidden': 'true',
  },
  template: `<canvas #canvasEl class="nf-canvas-edge-layer__canvas"></canvas>`,
})
export class NFlowCanvasEdgeLayerComponent {
  private readonly store = inject(NFlowStore);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly canvasRef =
    viewChild<ElementRef<HTMLCanvasElement>>('canvasEl');
  private paths = new Map<string, Path2D>();
  private readonly markerPaths = new Map<string, Path2D>();
  private rafId: number | null = null;
  private isBrowserReady = false;

  constructor() {
    afterNextRender(() => {
      this.isBrowserReady = true;
      this.schedulePaint();
      this.repaintWithTheme();
    });

    effect(() => {
      // Subscribe reactively to edges, viewport, container size, execution & diff overlays
      this.store.resolvedEdges();
      this.store.viewport();
      this.store.containerSize();
      this.store.lodLevel();
      this.store.executionState();
      this.store.graphDiff();

      if (this.isBrowserReady && isPlatformBrowser(this.platformId)) {
        this.schedulePaint();
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    });
  }

  /** Returns the edge at a point of the graph, if any. The last one is on top. */
  edgeAt(point: NFlowPoint): NFlowEdge | null {
    const ctx = this.canvasRef()?.nativeElement.getContext('2d');
    if (!ctx) {
      return null;
    }
    const edges = this.store.resolvedEdges();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.lineWidth = Math.max(18, 14 / this.store.viewport().zoom);
    let found: NFlowEdge | null = null;
    for (let i = edges.length - 1; i >= 0 && !found; i--) {
      const item = edges[i];
      if (
        this.store.isSelectable(item.edge) &&
        ctx.isPointInStroke(this.pathOf(item), point.x, point.y)
      ) {
        found = item.edge;
      }
    }
    ctx.restore();
    return found;
  }

  /** The colors come from CSS, so another theme needs another paint. */
  private repaintWithTheme(): void {
    const observer = new MutationObserver(() => this.schedulePaint());
    let element: Element | null | undefined =
      this.host.nativeElement.closest('.nf-flow')?.parentElement;
    for (; element; element = element.parentElement) {
      observer.observe(element, {
        attributes: true,
        attributeFilter: ['class', 'style', 'data-n-theme', 'data-theme'],
      });
    }
    const dark = matchMedia('(prefers-color-scheme: dark)');
    const repaint = () => this.schedulePaint();
    dark.addEventListener('change', repaint);
    this.destroyRef.onDestroy(() => {
      observer.disconnect();
      dark.removeEventListener('change', repaint);
    });
  }

  /** Straight lines are enough when the graph is very far. */
  private pathOf(item: NFlowResolvedEdge): Path2D {
    const data =
      this.store.lodLevel() === 'minimal'
        ? `M${item.sourceX},${item.sourceY} L${item.targetX},${item.targetY}`
        : item.path;
    let path = this.paths.get(data);
    if (!path) {
      path = new Path2D(data);
      this.paths.set(data, path);
    }
    return path;
  }

  private drawMarker(
    ctx: CanvasRenderingContext2D,
    marker: NFlowResolvedMarker,
    tip: NFlowPoint,
    direction: NFlowPoint,
    color: string,
    background: string,
  ): void {
    const shape = getMarkerShape(marker.type);
    let path = this.markerPaths.get(shape.path);
    if (!path) {
      path = new Path2D(shape.path);
      this.markerPaths.set(shape.path, path);
    }
    ctx.save();
    ctx.translate(
      tip.x - direction.x * marker.gap,
      tip.y - direction.y * marker.gap,
    );
    ctx.rotate(Math.atan2(direction.y, direction.x));
    // Same drawing as the SVG marker, which has a view box of 14 by 16.
    const scale = Math.min(marker.width / 14, marker.height / 16);
    ctx.scale(scale, scale);
    ctx.setLineDash([]);
    ctx.lineWidth = shape.fill === 'line' ? 1 : marker.strokeWidth;
    ctx.strokeStyle = color;
    if (shape.fill !== 'none') {
      ctx.fillStyle = shape.fill === 'line' ? color : background;
      ctx.fill(path);
    }
    ctx.stroke(path);
    ctx.restore();
  }

  private schedulePaint(): void {
    if (this.rafId !== null) {
      return;
    }
    if (typeof requestAnimationFrame === 'undefined') {
      this.paint();
      return;
    }
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.paint();
    });
  }

  private paint(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) {
      return;
    }

    const size = this.store.containerSize();
    if (size.width <= 0 || size.height <= 0) {
      return;
    }

    const dpr =
      typeof globalThis.devicePixelRatio === 'number'
        ? Math.min(globalThis.devicePixelRatio, 2)
        : 1;
    const pixelW = Math.max(1, Math.round(size.width * dpr));
    const pixelH = Math.max(1, Math.round(size.height * dpr));

    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.width, size.height);

    const vp = this.store.viewport();
    const edges = this.store.resolvedEdges();
    if (edges.length === 0) {
      return;
    }

    ctx.save();
    ctx.translate(vp.x, vp.y);
    ctx.scale(vp.zoom, vp.zoom);
    ctx.lineJoin = 'round';

    const isMinimal = this.store.lodLevel() === 'minimal';
    const markers = new Map(
      this.store.resolvedMarkers().map((marker) => [marker.id, marker]),
    );

    // A canvas does not know CSS variables, so the element resolves them.
    const style = getComputedStyle(canvas);
    const colors = new Map<string, string>();
    const resolve = (color: string): string => {
      let resolved = colors.get(color);
      if (resolved === undefined) {
        canvas.style.color = color;
        resolved = style.color;
        colors.set(color, resolved);
      }
      return resolved;
    };

    // Keeps only the paths that are still in use.
    const previous = this.paths;
    this.paths = new Map();
    for (const item of edges) {
      const cached = previous.get(item.path);
      if (cached) {
        this.paths.set(item.path, cached);
      }

      // The layer with the grips draws the selected edges.
      if (item.selected) {
        continue;
      }
      ctx.strokeStyle = resolve(item.strokeColor);
      ctx.lineWidth = isMinimal
        ? Math.max(1.2, (item.strokeWidth / Math.max(vp.zoom, 0.25)) * 0.4)
        : item.strokeWidth;
      ctx.lineCap = item.lineCap;
      ctx.setLineDash(
        isMinimal
          ? []
          : item.dashes.length > 0
            ? [...item.dashes]
            : item.animation === 'dash' || item.animation === 'both'
              ? [6, 5]
              : [],
      );
      ctx.stroke(this.pathOf(item));

      const start = item.markerStartId && markers.get(item.markerStartId);
      const end = item.markerEndId && markers.get(item.markerEndId);
      if (!isMinimal && (start || end)) {
        const directions = getPathDirections(item.path);
        if (start) {
          this.drawMarker(
            ctx,
            start,
            { x: item.sourceX, y: item.sourceY },
            directions.start,
            resolve(start.color),
            resolve('var(--nf-bg)'),
          );
        }
        if (end) {
          this.drawMarker(
            ctx,
            end,
            { x: item.targetX, y: item.targetY },
            directions.end,
            resolve(end.color),
            resolve('var(--nf-bg)'),
          );
        }
      }
    }
    canvas.style.color = '';

    ctx.restore();
  }
}
