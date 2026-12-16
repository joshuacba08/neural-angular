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

import { NFlowStore } from '../../store/flow.store.js';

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

  private readonly canvasRef = viewChild<ElementRef<HTMLElement>>('canvasEl');
  private rafId: number | null = null;
  private isBrowserReady = false;

  constructor() {
    afterNextRender(() => {
      this.isBrowserReady = true;
      this.schedulePaint();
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
    const canvas = this.canvasRef()?.nativeElement as
      | (HTMLElement & {
          width: number;
          height: number;
          getContext(id: '2d'): CanvasRenderingContext2D | null;
        })
      | undefined;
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
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const canUsePath2D = typeof Path2D !== 'undefined';
    const isMinimal = this.store.lodLevel() === 'minimal';

    for (const item of edges) {
      let stroke = item.edge.strokeColor ?? 'rgba(138, 180, 248, 0.45)';
      if (item.selected) {
        stroke = '#669df6';
      } else if (item.hovered) {
        stroke = '#8ab4f8';
      } else if (item.diffStatus === 'added') {
        stroke = '#34d399';
      } else if (item.diffStatus === 'modified') {
        stroke = '#fbbf24';
      } else if (item.diffStatus === 'removed') {
        stroke = '#f87171';
      } else if (item.execution?.status === 'error') {
        stroke = '#f87171';
      } else if (item.execution?.active || item.execution?.status === 'running') {
        stroke = '#38bdf8';
      } else if (item.execution?.status === 'success') {
        stroke = '#34d399';
      }

      ctx.strokeStyle = stroke;
      ctx.lineWidth = item.selected
        ? item.strokeWidth + 0.8
        : isMinimal
          ? Math.max(1.2, item.strokeWidth / Math.max(vp.zoom, 0.25) * 0.4)
          : item.strokeWidth;

      if (canUsePath2D && !isMinimal) {
        ctx.stroke(new Path2D(item.path));
      } else {
        ctx.beginPath();
        ctx.moveTo(item.sourceX, item.sourceY);
        ctx.lineTo(item.targetX, item.targetY);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}
