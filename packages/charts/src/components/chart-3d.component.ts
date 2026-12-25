import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  PLATFORM_ID,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

import {
  type NeuralChart3DBackend,
  type NeuralChart3DController,
  type NeuralChart3DPalette,
  type NeuralChart3DTheme,
  type NeuralChart3DType,
  mountNeuralChart3D,
} from '../webgl3d-engine.js';

/**
 * SSR-safe interactive 3D chart component powered by native WebGL2 GLSL shaders
 * with automatic Canvas 2D fallback, 360° orbit drag, and live Dark/Light theming.
 */
@Component({
  selector: 'n-chart-3d',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="n-chart-3d-shell" [style.height]="height()">
      @if (title() || subtitle()) {
        <header class="n-chart-3d-head">
          @if (title()) {
            <strong class="n-chart-3d-title">{{ title() }}</strong>
          }
          @if (subtitle()) {
            <span class="n-chart-3d-subtitle">{{ subtitle() }}</span>
          }
        </header>
      }
      <div #stage class="n-chart-3d-stage" role="img" [attr.aria-label]="title() || 'Interactive 3D chart'"></div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .n-chart-3d-shell {
        position: relative;
        width: 100%;
        border-radius: var(--n-radius-lg, 14px);
        overflow: hidden;
        border: 1px solid var(--n-border-1, rgba(255, 255, 255, 0.08));
        background: var(--n-surface-1, #0a0b16);
      }
      .n-chart-3d-head {
        position: absolute;
        top: 12px;
        left: 14px;
        z-index: 2;
        pointer-events: none;
        display: grid;
        gap: 2px;
      }
      .n-chart-3d-title {
        font-size: 0.88rem;
        font-weight: 700;
        color: var(--n-text-1, #ffffff);
      }
      .n-chart-3d-subtitle {
        font-size: 0.74rem;
        color: var(--n-text-2, rgba(255, 255, 255, 0.65));
      }
      .n-chart-3d-stage {
        width: 100%;
        height: 100%;
      }
    `,
  ],
})
export class NChart3D {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly stageRef = viewChild<ElementRef<HTMLElement>>('stage');

  /** 3D visualization family: `'surface'`, `'bar'`, or `'globe'`. */
  readonly type = input<NeuralChart3DType>('surface');
  /** Color ramp palette applied to the 3D shaders. */
  readonly palette = input<NeuralChart3DPalette>('neural');
  /** Color scheme (`'auto'` tracks `data-n-theme` / `data-site-theme`). */
  readonly theme = input<'auto' | NeuralChart3DTheme>('auto');
  /** Enables continuous wave/telemetry animation. */
  readonly streaming = input(true, { transform: booleanAttribute });
  /** Slowly orbits the camera when the user is not dragging. */
  readonly autoRotate = input(true, { transform: booleanAttribute });
  /** CSS height of the 3D viewport container. */
  readonly height = input('420px');
  /** Optional overlay title displayed inside the top-left corner. */
  readonly title = input<string | undefined>(undefined);
  /** Optional overlay subtitle displayed below the title. */
  readonly subtitle = input<string | undefined>(undefined);

  private readonly backendState = signal<NeuralChart3DBackend | 'ssr'>('ssr');
  /** Active GPU backend (`'webgl2'`, `'canvas2d'`, or `'ssr'` during server rendering). */
  readonly backend = this.backendState.asReadonly();

  private controller: NeuralChart3DController | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private themeObserver: MutationObserver | null = null;

  constructor() {
    effect(() => {
      // The chart mounts after the first run of this effect.
      this.backendState();
      const ctrl = this.controller;
      if (!ctrl) return;
      ctrl.setType(this.type());
      ctrl.setPalette(this.palette());
      ctrl.setStreaming(this.streaming());
      ctrl.setAutoRotate(this.autoRotate());
      ctrl.setTheme(this.resolveTheme());
    });

    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return;
      const stage = this.stageRef()?.nativeElement;
      if (!stage) return;

      this.controller = mountNeuralChart3D(stage, this.type(), this.resolveTheme(), {
        palette: this.palette(),
        streaming: this.streaming(),
        autoRotate: this.autoRotate(),
      });
      this.backendState.set(this.controller.backend);

      const win = this.doc.defaultView;
      if (win && 'ResizeObserver' in win) {
        this.resizeObserver = new win.ResizeObserver(() => this.controller?.resize());
        this.resizeObserver.observe(stage);
      }
      if (win && 'MutationObserver' in win) {
        this.themeObserver = new win.MutationObserver(() => {
          this.controller?.setTheme(this.resolveTheme());
        });
        this.themeObserver.observe(this.doc.documentElement, {
          attributes: true,
          attributeFilter: ['data-n-theme', 'data-site-theme'],
        });
      }
    });

    this.destroyRef.onDestroy(() => {
      this.resizeObserver?.disconnect();
      this.themeObserver?.disconnect();
      this.controller?.dispose();
      this.controller = null;
    });
  }

  /** Resets the 3D orbit camera yaw, pitch, and zoom to defaults. */
  resetCamera(): void {
    this.controller?.resetCamera();
  }

  /** Returns a PNG data URL snapshot of the current 3D frame, or `null` during SSR. */
  exportPng(): string | null {
    return this.controller ? this.controller.getCanvas().toDataURL('image/png') : null;
  }

  private resolveTheme(): NeuralChart3DTheme {
    const explicit = this.theme();
    if (explicit === 'dark' || explicit === 'light') {
      return explicit;
    }
    const attr =
      this.doc.documentElement?.getAttribute('data-n-theme') ??
      this.doc.documentElement?.getAttribute('data-site-theme');
    return attr === 'light' ? 'light' : 'dark';
  }
}
