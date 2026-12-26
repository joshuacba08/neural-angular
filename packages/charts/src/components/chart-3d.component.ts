import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  LOCALE_ID,
  signal,
  viewChild,
} from '@angular/core';

import { injectNChartsMessages } from '../i18n/charts-messages.provider.js';
import { detectHostChartTheme, findChartThemeScope } from '../theme-adapter.js';
import type { NChartValueFormat } from '../types.js';
import { createChartValueFormatter } from '../value-format.js';
import {
  type NeuralChart3DBackend,
  type NeuralChart3DController,
  type NeuralChart3DData,
  type NeuralChart3DHover,
  type NeuralChart3DPalette,
  type NeuralChart3DPlace,
  type NeuralChart3DTheme,
  type NeuralChart3DType,
  mountNeuralChart3D,
} from '../webgl3d-engine.js';

let nextChart3dId = 0;

/**
 * SSR-safe interactive 3D chart component powered by native WebGL2 GLSL shaders
 * with automatic Canvas 2D fallback, 360° orbit drag, and live Dark/Light theming.
 */
@Component({
  selector: 'n-chart-3d',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The input is also an attribute, which the browser would show as a tooltip.
  host: { '[attr.title]': 'null' },
  template: `
    <div
      class="n-chart-3d-shell"
      [style.height]="height()"
      [attr.data-n-theme]="theme() === 'auto' ? null : theme()"
    >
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
      <div
        #stage
        class="n-chart-3d-stage"
        role="img"
        tabindex="0"
        [attr.aria-label]="ariaLabel() || title() || text.chart3d"
        [attr.aria-describedby]="uid + '-help'"
      ></div>
      @if (tooltip(); as tip) {
        <div class="n-chart-3d-tooltip" aria-hidden="true" [style.left.px]="tip.x" [style.top.px]="tip.y">
          <span>{{ tip.label }}</span>
          @if (tip.value !== null) {
            <strong>{{ tip.value }}</strong>
          }
        </div>
      }
      <div class="n-chart-3d-hidden">
        <span [id]="uid + '-help'">{{ text.chart3dHelp }}</span>
        @if (table(); as rows) {
          <table>
            <caption>{{ ariaLabel() || title() || text.chart3d }}</caption>
            @if (rows.header; as header) {
              <thead>
                <tr>
                  <td></td>
                  @for (name of header; track $index) {
                    <th scope="col">{{ name }}</th>
                  }
                </tr>
              </thead>
            }
            <tbody>
              @for (row of rows.body; track $index) {
                <tr>
                  <th scope="row">{{ row.label }}</th>
                  @for (value of row.values; track $index) {
                    <td>{{ value ?? text.noValue }}</td>
                  }
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .n-chart-3d-shell {
        font-family: var(--n-font-body, system-ui, sans-serif);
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
        position: absolute;
        inset: 0;
        border-radius: inherit;
      }
      .n-chart-3d-stage:focus-visible {
        outline: 2px solid var(--n-color-primary, #4285f4);
        outline-offset: -3px;
        z-index: 1;
      }
      .n-chart-3d-tooltip {
        position: absolute;
        z-index: 3;
        display: grid;
        gap: 2px;
        max-width: 220px;
        padding: 6px 10px;
        border: 1px solid var(--n-border-2, rgba(130, 140, 165, 0.4));
        border-radius: 8px;
        background: var(--n-surface-2, #141426);
        color: var(--n-text-1, #ffffff);
        font-size: 0.75rem;
        pointer-events: none;
        transform: translate(-50%, calc(-100% - 12px));
      }
      .n-chart-3d-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    `,
  ],
})
export class NChart3D {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly locale = inject(LOCALE_ID);
  protected readonly text = injectNChartsMessages();
  protected readonly uid = `n-chart-3d-${++nextChart3dId}`;
  private readonly stageRef = viewChild<ElementRef<HTMLElement>>('stage');

  /** 3D visualization family: `'surface'`, `'bar'`, or `'globe'`. */
  readonly type = input<NeuralChart3DType>('surface');
  /** Color ramp palette applied to the 3D shaders. */
  readonly palette = input<NeuralChart3DPalette>('neural');
  /** Color scheme (`'auto'` tracks `data-n-theme` / `data-site-theme`). */
  readonly theme = input<'auto' | NeuralChart3DTheme>('auto');
  /**
   * Rows of values for the surface and the bars. Without them, or without `places` in a globe,
   * the chart shows a sample shape.
   */
  readonly values = input<readonly (readonly (number | null)[])[] | undefined>(undefined);
  /** Names of the rows of `values`. */
  readonly rowLabels = input<readonly string[] | undefined>(undefined);
  /** Names of the columns of `values`. */
  readonly columnLabels = input<readonly string[] | undefined>(undefined);
  /** Places of the globe. */
  readonly places = input<readonly NeuralChart3DPlace[] | undefined>(undefined);
  /** Lines of the globe, as pairs of positions in `places`. */
  readonly routes = input<readonly (readonly [number, number])[] | undefined>(undefined);
  /** How the values are written. By default, as numbers in the language of the application. */
  readonly valueFormat = input<NChartValueFormat | undefined>(undefined);
  /** Accessible label for screen readers. By default, the title. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Moves the sample shapes, and the points along the lines of the globe. */
  readonly streaming = input(true, { transform: booleanAttribute });
  /** Slowly orbits the camera, unless the user drags it or prefers reduced motion. */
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

  private readonly data = computed<NeuralChart3DData | null>(() => {
    const values = this.values();
    const places = this.places();
    return values || places ? { values, places, routes: this.routes() } : null;
  });
  private readonly write = computed(() => {
    const format = createChartValueFormatter(this.locale, this.valueFormat());
    return (value: number | null | undefined) =>
      value === null || value === undefined ? null : format(value);
  });
  private readonly hover = signal<NeuralChart3DHover | null>(null);

  private readonly columns = computed(() =>
    Math.max(0, ...(this.values() ?? []).map((row) => row.length)),
  );
  private rowName(index: number): string {
    return this.rowLabels()?.[index] ?? this.text.row(index + 1);
  }
  private columnName(index: number): string {
    return this.columnLabels()?.[index] ?? this.text.column(index + 1);
  }

  protected readonly tooltip = computed(() => {
    const hover = this.hover();
    if (!hover) return null;
    const { index, x, y } = hover;
    if (this.type() === 'globe') {
      const place = this.places()?.[index];
      return place ? { x, y, label: place.label, value: this.write()(place.value) } : null;
    }
    const row = Math.floor(index / this.columns());
    const column = index % this.columns();
    return {
      x,
      y,
      label: `${this.rowName(row)}, ${this.columnName(column)}`,
      value: this.write()(this.values()?.[row]?.[column]),
    };
  });

  /** The data, for screen readers. */
  protected readonly table = computed(() => {
    const write = this.write();
    if (this.type() === 'globe') {
      const places = this.places();
      return places
        ? { header: null, body: places.map((p) => ({ label: p.label, values: [write(p.value)] })) }
        : null;
    }
    const values = this.values();
    if (!values) return null;
    const columns = Array.from({ length: this.columns() }, (_, i) => i);
    return {
      header: columns.map((i) => this.columnName(i)),
      body: values.map((row, i) => ({
        label: this.rowName(i),
        values: columns.map((column) => write(row[column])),
      })),
    };
  });

  constructor() {
    effect(() => {
      // The chart mounts after the first run of this effect.
      this.backendState();
      const ctrl = this.controller;
      const [type, palette, data] = [this.type(), this.palette(), this.data()];
      const [streaming, autoRotate, theme] = [this.streaming(), this.autoRotate(), this.resolveTheme()];
      if (!ctrl) return;
      ctrl.setType(type);
      ctrl.setPalette(palette);
      ctrl.setData(data);
      ctrl.setStreaming(streaming);
      ctrl.setAutoRotate(autoRotate);
      ctrl.setTheme(theme);
    });

    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return;
      const stage = this.stageRef()?.nativeElement;
      if (!stage) return;

      this.controller = mountNeuralChart3D(stage, this.type(), this.resolveTheme(), {
        palette: this.palette(),
        streaming: this.streaming(),
        autoRotate: this.autoRotate(),
        data: this.data(),
        onHover: (hover) => this.hover.set(hover),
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
        const options = {
          attributes: true,
          attributeFilter: ['data-n-theme', 'data-site-theme', 'class'],
        };
        this.themeObserver.observe(this.doc.documentElement, options);
        const scope = findChartThemeScope(this.host);
        if (scope && scope !== this.doc.documentElement) this.themeObserver.observe(scope, options);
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
    return detectHostChartTheme(this.doc, isPlatformBrowser(this.platformId) ? this.host : null);
  }
}
