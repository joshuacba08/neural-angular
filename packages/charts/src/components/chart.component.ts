import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  ErrorHandler,
  inject,
  input,
  output,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import type * as EChartsCore from 'echarts/core';
import type { EChartsType } from 'echarts/core';

import { buildCompoundChartOption, mergeChartOptions } from '../option-builders.js';
import { NEURAL_CHARTS_CONFIG } from '../provide-charts.js';
import { loadNeuralECharts } from '../registry.js';
import { detectHostChartTheme, resolveNeuralChartPalette } from '../theme-adapter.js';
import type {
  NChartOption,
  NChartPalettePreset,
  NChartPointEvent,
  NChartReadyEvent,
  NChartRenderer,
  NChartResolvedTheme,
  NChartThemeMode,
} from '../types.js';
import {
  NChartAnnotation,
  NChartBand,
  NChartReferenceLine,
  NChartSeries,
} from './chart-directives.js';
import { NEURAL_CHART_SYNC_GROUP, NSyncedCharts } from './synced-charts.component.js';

/**
 * Unified Neural Angular chart surface powered by Apache ECharts 6.
 *
 * Supports dual SVG and Canvas rendering from the same Angular Signals API,
 * automatic `--n-*` Dark/Light theme resolution, SSR-safe browser hydration,
 * compound declarative children (`<n-chart-series>`, `<n-chart-band>`,
 * `<n-chart-annotation>`, `<n-chart-reference-line>`), and synced chart groups.
 */
@Component({
  selector: 'n-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="n-chart"
      [class.n-chart--loading]="loading()"
      [style.height]="height()"
      role="img"
      [attr.aria-label]="computedAriaLabel()"
    >
      <div #canvasHost class="n-chart__canvas"></div>

      @if (empty() && !loading()) {
        <div class="n-chart__overlay">
          <span>{{ emptyText() }}</span>
        </div>
      }

      @if (loading()) {
        <div class="n-chart__overlay" aria-busy="true">
          <span class="n-chart__spinner" aria-hidden="true"></span>
          <span>Rendering chart…</span>
        </div>
      }
    </div>
    <ng-content />
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-chart {
        position: relative;
        width: 100%;
        min-height: 160px;
      }

      .n-chart__canvas {
        width: 100%;
        height: 100%;
      }

      .n-chart__overlay {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        border-radius: var(--n-radius-md, 12px);
        background: color-mix(in srgb, var(--n-surface-1, #0f0f1c) 84%, transparent);
        color: var(--n-text-2, rgba(255, 255, 255, 0.66));
        font-family: var(--n-font-body, system-ui, sans-serif);
        font-size: var(--n-font-size-13, 0.8125rem);
        pointer-events: none;
      }

      .n-chart__spinner {
        width: 16px;
        height: 16px;
        border-radius: 50%;
        border: 2px solid color-mix(in srgb, var(--n-color-primary, #4285f4) 26%, transparent);
        border-top-color: var(--n-color-primary, #4285f4);
        animation: n-chart-spin 0.7s linear infinite;
      }

      @keyframes n-chart-spin {
        to {
          transform: rotate(1turn);
        }
      }
    `,
  ],
})
export class NChart {
  private readonly globalConfig = inject(NEURAL_CHARTS_CONFIG);
  private readonly doc = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly errorHandler = inject(ErrorHandler);
  private readonly parentSynced = inject(NSyncedCharts, { optional: true });
  private readonly fallbackSyncGroup = inject(NEURAL_CHART_SYNC_GROUP, { optional: true });

  /** Rendering backend (`'svg'` or `'canvas'`). Switchable at runtime. */
  readonly renderer = input<NChartRenderer>(this.globalConfig.renderer);
  /** Theme mode: `'auto'` tracks `data-n-theme` / `data-site-theme`. */
  readonly theme = input<NChartThemeMode>(this.globalConfig.theme);
  /** Built-in series palette preset (`'neural'`, `'ocean'`, or `'emerald'`). */
  readonly palette = input<NChartPalettePreset>(this.globalConfig.palette);
  /** CSS height of the chart viewport. */
  readonly height = input<string>('360px');
  /** Raw ECharts option object (used when not composing `<n-chart-series>` children). */
  readonly options = input<NChartOption | null>(null);
  /** Deep-merged overrides applied on top of either compound or raw `options`. */
  readonly optionOverrides = input<Record<string, unknown> | null>(null);

  /** Title of the chart. */
  readonly title = input<string | undefined>(undefined);
  /** Text below the title. */
  readonly subtitle = input<string | undefined>(undefined);
  /** Labels of the x axis, one per data point. */
  readonly categories = input<readonly string[] | undefined>(undefined);
  /** Name of the y axis. */
  readonly yAxisName = input<string | undefined>(undefined);
  /** Lowest value of the y axis. By default it depends on the data. */
  readonly yAxisMin = input<number | undefined>(undefined);
  /** Highest value of the y axis. By default it depends on the data. */
  readonly yAxisMax = input<number | undefined>(undefined);
  /** Shows the legend. By default it depends on the number of series. */
  readonly showLegend = input<boolean | undefined>(undefined);
  /** Lets the user zoom in on a range of the x axis. */
  readonly showDataZoom = input(false, { transform: booleanAttribute });
  /** Animates changes, unless the user prefers reduced motion. */
  readonly animations = input<boolean>(this.globalConfig.animations);

  /** Optional sync group id (inherits from ancestor `<n-synced-charts>` when omitted). */
  readonly syncGroup = input<string | undefined>(undefined);
  /** Displays a subtle loading overlay. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Displays an empty state overlay. */
  readonly empty = input(false, { transform: booleanAttribute });
  /** Message displayed when `empty` is true. */
  readonly emptyText = input<string>('No data available');
  /** Accessible label for screen readers. */
  readonly ariaLabel = input<string | undefined>(undefined);

  /** Emits whenever the underlying ECharts instance initializes or switches renderer. */
  readonly chartReady = output<NChartReadyEvent>();
  /** Emits when the user clicks a plotted data point or bar. */
  readonly pointClick = output<NChartPointEvent>();
  /** Emits the effective resolved theme (`'dark' | 'light'`). */
  readonly themeResolved = output<NChartResolvedTheme>();

  private readonly canvasHost = viewChild.required<ElementRef<HTMLDivElement>>('canvasHost');
  private readonly seriesChildren = contentChildren(NChartSeries);
  private readonly bandChildren = contentChildren(NChartBand);
  private readonly annotationChildren = contentChildren(NChartAnnotation);
  private readonly referenceLineChildren = contentChildren(NChartReferenceLine);

  private readonly echartsLib = signal<typeof EChartsCore | null>(null);
  private readonly chartInstance = signal<EChartsType | null>(null);
  private readonly detectedTheme = signal<NChartResolvedTheme>('dark');
  private readonly themeTick = signal(0);

  readonly resolvedTheme = computed<NChartResolvedTheme>(() => {
    const mode = this.theme();
    return mode === 'auto' ? this.detectedTheme() : mode;
  });

  readonly effectiveSyncGroup = computed<string | undefined>(() => {
    return this.syncGroup() ?? this.parentSynced?.group() ?? this.fallbackSyncGroup?.();
  });

  readonly computedAriaLabel = computed(() => {
    return this.ariaLabel() ?? this.title() ?? 'Interactive chart';
  });

  readonly resolvedOption = computed<NChartOption>(() => {
    this.themeTick();
    const theme = this.resolvedTheme();
    const isBrowser = isPlatformBrowser(this.platformId);
    const palette = resolveNeuralChartPalette(
      theme,
      isBrowser ? this.hostRef.nativeElement : null,
      this.palette(),
    );
    const reducedMotion =
      isBrowser &&
      typeof this.doc.defaultView?.matchMedia === 'function' &&
      this.doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animations = this.animations() && !reducedMotion;

    const rawOptions = this.options();
    const baseOption: Record<string, unknown> = rawOptions
      ? { ...(rawOptions as Record<string, unknown>) }
      : (buildCompoundChartOption(
          {
            title: this.title(),
            subtitle: this.subtitle(),
            categories: this.categories(),
            yAxisName: this.yAxisName(),
            yAxisMin: this.yAxisMin(),
            yAxisMax: this.yAxisMax(),
            showLegend: this.showLegend(),
            showDataZoom: this.showDataZoom(),
            animations,
            series: this.seriesChildren().map((s) => s.toConfig()),
            bands: this.bandChildren().map((b) => b.toConfig()),
            annotations: this.annotationChildren().map((a) => a.toConfig()),
            referenceLines: this.referenceLineChildren().map((r) => r.toConfig()),
          },
          palette,
        ) as Record<string, unknown>);

    return mergeChartOptions(baseOption, this.optionOverrides());
  });

  constructor() {
    afterNextRender(() => {
      this.syncDetectedTheme();

      if (typeof MutationObserver !== 'undefined' && this.doc?.documentElement) {
        const observer = new MutationObserver(() => this.syncDetectedTheme());
        observer.observe(this.doc.documentElement, {
          attributes: true,
          attributeFilter: ['data-n-theme', 'data-site-theme', 'class'],
        });
        this.destroyRef.onDestroy(() => observer.disconnect());
      }

      void loadNeuralECharts().then(
        (lib) => {
          if (!this.destroyRef.destroyed) {
            this.echartsLib.set(lib);
          }
        },
        (error: unknown) => {
          if (!this.destroyRef.destroyed) {
            this.errorHandler.handleError(error);
          }
        },
      );
    });

    effect(() => {
      this.themeResolved.emit(this.resolvedTheme());
    });

    effect((onCleanup) => {
      const lib = this.echartsLib();
      const renderer = this.renderer();
      if (!lib) return;

      const el = this.canvasHost().nativeElement;
      const instance = lib.init(el, undefined, { renderer });
      const group = this.effectiveSyncGroup();
      if (group) {
        instance.group = group;
        lib.connect(group);
      }

      instance.on('click', (params: Record<string, unknown>) => {
        this.pointClick.emit({
          seriesName: String(params['seriesName'] ?? ''),
          name: String(params['name'] ?? ''),
          dataIndex: Number(params['dataIndex'] ?? -1),
          seriesIndex: Number(params['seriesIndex'] ?? -1),
          value: params['value'],
          rawEvent: params,
        });
      });

      const resizeObserver =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(() => instance.resize())
          : undefined;
      resizeObserver?.observe(el);

      this.chartInstance.set(instance);
      this.chartReady.emit({
        instance,
        renderer,
        theme: this.resolvedTheme(),
      });

      onCleanup(() => {
        resizeObserver?.disconnect();
        instance.dispose();
        if (this.chartInstance() === instance) {
          this.chartInstance.set(null);
        }
      });
    });

    effect(() => {
      const instance = this.chartInstance();
      const lib = this.echartsLib();
      const group = this.effectiveSyncGroup();
      if (!instance || !lib) return;
      if (group) {
        instance.group = group;
        lib.connect(group);
      }
    });

    effect(() => {
      const instance = this.chartInstance();
      const option = this.resolvedOption();
      if (!instance || !option) return;
      instance.setOption(option, { notMerge: true, lazyUpdate: false });
    });
  }

  /** Forces an immediate layout recalculation. */
  resize(): void {
    this.chartInstance()?.resize();
  }

  /** Returns the active ECharts instance (browser only). */
  getInstance(): EChartsType | null {
    return this.chartInstance();
  }

  /** Exports the currently rendered chart as a data URL (PNG for Canvas, SVG for SVG). */
  exportDataUrl(type?: 'png' | 'svg'): string | null {
    const instance = this.chartInstance();
    if (!instance) return null;
    const resolvedType = type ?? (this.renderer() === 'svg' ? 'svg' : 'png');
    return instance.getDataURL({ type: resolvedType, pixelRatio: 2 });
  }

  private syncDetectedTheme(): void {
    const next = detectHostChartTheme(this.doc, this.hostRef.nativeElement);
    this.detectedTheme.set(next);
    this.themeTick.update((n) => n + 1);
  }
}
