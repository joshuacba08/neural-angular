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
  LOCALE_ID,
  output,
  PLATFORM_ID,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type * as EChartsCore from 'echarts/core';
import type { EChartsType } from 'echarts/core';

import { readChartTable, summarizeChartTable } from '../chart-table.js';
import { injectNChartsMessages } from '../i18n/charts-messages.provider.js';
import { buildCompoundChartOption, mergeChartOptions } from '../option-builders.js';
import { describeOptionShape, keepChartState } from '../option-update.js';
import { NEURAL_CHARTS_CONFIG } from '../provide-charts.js';
import { loadNeuralECharts } from '../registry.js';
import {
  buildNeuralEChartsTheme,
  detectHostChartTheme,
  findChartThemeScope,
  resolveNeuralChartPalette,
} from '../theme-adapter.js';
import type {
  NChartAxisType,
  NChartImageOptions,
  NChartOption,
  NChartOptionSource,
  NChartPalettePreset,
  NChartPointEvent,
  NChartReadyEvent,
  NChartRenderer,
  NChartResolvedTheme,
  NChartThemeMode,
  NChartValueFormat,
} from '../types.js';
import { createChartValueFormatter, createEChartsLocale } from '../value-format.js';
import {
  NChartAnnotation,
  NChartBand,
  NChartReferenceLine,
  NChartSeries,
} from './chart-directives.js';
import { NEURAL_CHART_SYNC_GROUP, NSyncedCharts } from './synced-charts.component.js';

const THEME_ATTRIBUTES = ['data-n-theme', 'data-n-theme-preset', 'data-site-theme', 'class', 'style'];

let nextChartId = 0;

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
  // The input is also an attribute, which the browser would show as a tooltip.
  host: { '[attr.title]': 'null' },
  template: `
    <div
      class="n-chart"
      [class.n-chart--loading]="loading()"
      [class.n-chart--own-theme]="hasOwnTheme()"
      [style.height]="height()"
      [style.background]="hasOwnTheme() ? activePalette().surface : null"
    >
      <div
        #canvasHost
        class="n-chart__canvas"
        role="img"
        [attr.aria-label]="computedAriaLabel()"
        [attr.aria-describedby]="canRead() ? uid + '-help' : null"
        [attr.tabindex]="canRead() ? 0 : null"
        [attr.inert]="isEmpty() || loading() ? '' : null"
        (keydown)="onKeydown($event)"
        (blur)="stopReading()"
      ></div>

      <div role="status">
        @if (loading()) {
          <div class="n-chart__overlay">
            <span class="n-chart__spinner" aria-hidden="true"></span>
            <span>{{ text.loading }}</span>
          </div>
        } @else if (failed()) {
          <div class="n-chart__overlay n-chart__overlay--error">
            <span>{{ text.error }}</span>
            <button type="button" class="n-chart__retry" (click)="load()">{{ text.retry }}</button>
          </div>
        } @else if (isEmpty()) {
          <div class="n-chart__overlay">
            <span>{{ emptyText() ?? text.empty }}</span>
          </div>
        }
        <span class="n-chart__hidden">{{ announcement() }}</span>
      </div>

      @if (canRead()) {
        <span class="n-chart__hidden" [id]="uid + '-help'">{{ text.chartHelp }}</span>
      }
      @if (visibleTable(); as table) {
        <div class="n-chart__hidden">
          <table>
            <caption>{{ computedAriaLabel() }}</caption>
            <thead>
              <tr>
                <th scope="col">{{ table.corner }}</th>
                @for (column of table.columns; track $index) {
                  <th scope="col">{{ column }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of table.rows; track $index) {
                <tr>
                  <th scope="row">{{ row.label }}</th>
                  @for (value of row.values; track $index) {
                    <td>{{ value ?? text.noValue }}</td>
                  }
                </tr>
              }
            </tbody>
          </table>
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
        min-width: 0;
      }

      .n-chart {
        position: relative;
        width: 100%;
      }

      .n-chart--own-theme {
        border-radius: var(--n-radius-md, 12px);
      }

      /* Out of the flow, so a drawn chart does not stop its container from shrinking. */
      .n-chart__canvas {
        position: absolute;
        inset: 0;
        border-radius: inherit;
      }

      .n-chart__canvas:focus-visible {
        outline: 2px solid var(--n-color-primary, #4285f4);
        outline-offset: 2px;
      }

      .n-chart__overlay {
        position: absolute;
        inset: 0;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        align-content: center;
        justify-content: center;
        gap: 10px;
        border-radius: var(--n-radius-md, 12px);
        background: color-mix(in srgb, var(--n-surface-1, Canvas) 84%, transparent);
        color: var(--n-text-2, CanvasText);
        font-family: var(--n-font-body, system-ui, sans-serif);
        font-size: var(--n-font-size-13, 0.8125rem);
        text-align: center;
        pointer-events: none;
      }

      .n-chart__retry {
        min-height: 32px;
        padding: 4px 14px;
        border: 1px solid currentColor;
        border-radius: 999px;
        background: transparent;
        color: inherit;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
        pointer-events: auto;
      }

      .n-chart__hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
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

      @media (prefers-reduced-motion: reduce) {
        .n-chart__spinner {
          animation-duration: 3s;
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
  private readonly locale = inject(LOCALE_ID);
  protected readonly text = injectNChartsMessages();
  protected readonly uid = `n-chart-${++nextChartId}`;

  /** Rendering backend (`'svg'` or `'canvas'`). Switchable at runtime. */
  readonly renderer = input<NChartRenderer>(this.globalConfig.renderer);
  /** Theme mode: `'auto'` tracks `data-n-theme` / `data-site-theme`. */
  readonly theme = input<NChartThemeMode>(this.globalConfig.theme);
  /** Built-in series palette preset (`'neural'`, `'ocean'`, or `'emerald'`). */
  readonly palette = input<NChartPalettePreset>(this.globalConfig.palette);
  /** CSS height of the chart viewport. */
  readonly height = input<string>('360px');
  /**
   * Raw ECharts option, or a function that makes it with the colors of the theme (used when
   * not composing `<n-chart-series>` children).
   */
  readonly options = input<NChartOptionSource | null>(null);
  /**
   * Deep-merged overrides applied on top of either compound or raw `options`. The series and
   * axes are merged by position.
   */
  readonly optionOverrides = input<Record<string, unknown> | null>(null);

  /** Title of the chart. */
  readonly title = input<string | undefined>(undefined);
  /** Text below the title. */
  readonly subtitle = input<string | undefined>(undefined);
  /** Labels of the x axis, one per data point. */
  readonly categories = input<readonly string[] | undefined>(undefined);
  /** How the x axis reads its values. By default it depends on the data. */
  readonly xAxisType = input<NChartAxisType | undefined>(undefined);
  /** Name of the x axis. */
  readonly xAxisName = input<string | undefined>(undefined);
  /** Name of the y axis. */
  readonly yAxisName = input<string | undefined>(undefined);
  /** Name of the second y axis, which the series with `yAxisIndex="1"` use. */
  readonly secondaryYAxisName = input<string | undefined>(undefined);
  /** Lowest value of the y axis. By default it depends on the data. */
  readonly yAxisMin = input<number | undefined>(undefined);
  /** Highest value of the y axis. By default it depends on the data. */
  readonly yAxisMax = input<number | undefined>(undefined);
  /** Shows the legend. By default it depends on the number of series. */
  readonly showLegend = input<boolean | undefined>(undefined);
  /** Draws the bars from left to right, for long names. */
  readonly horizontal = input(false, { transform: booleanAttribute });
  /** Adds a pattern to each color, for people who do not see the difference. */
  readonly patterns = input(false, { transform: booleanAttribute });
  /**
   * How the values are written in the axis, the tooltip and the table for screen readers. By
   * default, as numbers in the language of the application (`LOCALE_ID`).
   */
  readonly valueFormat = input<NChartValueFormat | undefined>(undefined);
  /** Lets the user zoom in on a range of the x axis. The wheel zooms with Ctrl. */
  readonly showDataZoom = input(false, { transform: booleanAttribute });
  /** Animates changes, unless the user prefers reduced motion. */
  readonly animations = input(this.globalConfig.animations, { transform: booleanAttribute });

  /** Optional sync group id (inherits from ancestor `<n-synced-charts>` when omitted). */
  readonly syncGroup = input<string | undefined>(undefined);
  /** Displays a subtle loading overlay. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Displays an empty state overlay. By default, when no `<n-chart-series>` has data. */
  readonly empty = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value === undefined || value === null ? undefined : booleanAttribute(value)),
  });
  /** Message displayed when the chart is empty. */
  readonly emptyText = input<string | undefined>(undefined);
  /** Accessible label for screen readers. */
  readonly ariaLabel = input<string | undefined>(undefined);

  /** Emits whenever the underlying ECharts instance initializes or switches renderer. */
  readonly chartReady = output<NChartReadyEvent>();
  /** Emits when the user clicks a plotted data point or bar, or presses Enter on it. */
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
  private readonly reducedMotion = signal(false);
  private readonly width = signal<number | undefined>(undefined);
  protected readonly failed = signal(false);
  protected readonly announcement = signal('');
  /** Row and column of the value that the keyboard is on. */
  private reading: { row: number; column: number } | null = null;
  private lastShape = '';
  private lastTheme = '';

  readonly resolvedTheme = computed<NChartResolvedTheme>(() => {
    const mode = this.theme();
    return mode === 'auto' ? this.detectedTheme() : mode;
  });

  /** Whether the chart has a theme that is not the one around it. */
  protected readonly hasOwnTheme = computed(
    () => this.themeTick() > 0 && this.resolvedTheme() !== this.detectedTheme(),
  );

  readonly effectiveSyncGroup = computed<string | undefined>(() => {
    return this.syncGroup() ?? this.parentSynced?.group() ?? this.fallbackSyncGroup?.();
  });

  /** Colors of the chart in the current theme. */
  readonly activePalette = computed(
    () => {
      this.themeTick();
      return resolveNeuralChartPalette(
        this.resolvedTheme(),
        isPlatformBrowser(this.platformId) ? this.hostRef.nativeElement : null,
        this.palette(),
      );
    },
    // A change of an attribute of the page only matters if the colors change.
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );

  private readonly formatValue = computed(() =>
    createChartValueFormatter(this.locale, this.valueFormat()),
  );

  readonly resolvedOption = computed<NChartOption>(() => {
    const palette = this.activePalette();
    const animations = this.animations() && !this.reducedMotion();

    const source = this.options();
    if (source) {
      const raw = typeof source === 'function' ? source(palette) : source;
      return mergeChartOptions(
        { ...(raw as Record<string, unknown>), ...(animations ? {} : { animation: false }) },
        this.optionOverrides(),
      );
    }
    const title = this.title();
    const subtitle = this.subtitle();
    const base = buildCompoundChartOption(
      {
        title,
        subtitle,
        categories: this.categories(),
        xAxisType: this.xAxisType(),
        xAxisName: this.xAxisName(),
        yAxisName: this.yAxisName(),
        secondaryYAxisName: this.secondaryYAxisName(),
        yAxisMin: this.yAxisMin(),
        yAxisMax: this.yAxisMax(),
        horizontal: this.horizontal(),
        patterns: this.patterns(),
        showLegend: this.showLegend(),
        showDataZoom: this.showDataZoom(),
        animations,
        // Without a title, the width changes nothing.
        width: title || subtitle ? this.width() : undefined,
        formatValue: this.formatValue(),
        series: this.seriesChildren().map((s) => s.toConfig()),
        bands: this.bandChildren().map((b) => b.toConfig()),
        annotations: this.annotationChildren().map((a) => a.toConfig()),
        referenceLines: this.referenceLineChildren().map((r) => r.toConfig()),
      },
      palette,
    );
    return mergeChartOptions(base as Record<string, unknown>, this.optionOverrides());
  });

  protected readonly isEmpty = computed(() => {
    const series = this.seriesChildren();
    return (
      this.empty() ??
      (!this.options() && series.length > 0 && series.every((s) => s.data().length === 0))
    );
  });

  readonly computedAriaLabel = computed(() => {
    const rawTitle = this.options() ? this.resolvedOption()['title'] : undefined;
    const first = (Array.isArray(rawTitle) ? rawTitle[0] : rawTitle) as
      | { text?: string }
      | undefined;
    return this.ariaLabel() || this.title() || first?.text || this.text.chart;
  });

  /** The data of the chart, for the keyboard and for screen readers. */
  private readonly table = computed(() =>
    this.isEmpty()
      ? null
      : readChartTable(this.resolvedOption(), this.text, this.formatValue(), (value) =>
          this.formatDate(value),
        ),
  );
  protected readonly visibleTable = computed(() => {
    const table = this.table();
    return table && summarizeChartTable(table, this.resolvedOption(), this.text);
  });
  protected readonly canRead = computed(() => !!this.table()?.rows.length);

  constructor() {
    afterNextRender(() => {
      this.watchTheme();
      this.load();
    });

    effect(() => {
      this.themeResolved.emit(this.resolvedTheme());
    });

    effect((onCleanup) => {
      const lib = this.echartsLib();
      const renderer = this.renderer();
      if (!lib) return;

      // Only a new renderer needs another instance.
      const instance = untracked(() => this.createInstance(lib, renderer));
      const el = this.canvasHost().nativeElement;
      const resizeObserver =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(() => {
              // The observer also runs at the start, when the size is the one of the chart.
              if (el.clientWidth !== instance.getWidth() || el.clientHeight !== instance.getHeight()) {
                instance.resize();
              }
              this.width.set(el.clientWidth || undefined);
            })
          : undefined;
      resizeObserver?.observe(el);

      onCleanup(() => {
        resizeObserver?.disconnect();
        instance.dispose();
        if (untracked(this.chartInstance) === instance) {
          this.chartInstance.set(null);
        }
      });
    });

    effect(() => {
      const instance = this.chartInstance();
      const lib = this.echartsLib();
      const group = this.effectiveSyncGroup();
      if (!instance || !lib) return;
      instance.group = group ?? '';
      if (group) lib.connect(group);
    });

    effect(() => {
      const instance = this.chartInstance();
      const palette = this.activePalette();
      const option = this.resolvedOption();
      if (!instance) return;
      untracked(() => this.draw(instance, option, buildNeuralEChartsTheme(palette)));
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

  /**
   * Exports the currently rendered chart as a data URL. Both renderers can make both types. By
   * default, PNG for Canvas and SVG for SVG.
   */
  exportDataUrl(type?: 'png' | 'svg', options: NChartImageOptions = {}): string | null {
    const instance = this.chartInstance();
    const lib = this.echartsLib();
    if (!instance || !lib) return null;
    const palette = this.activePalette();
    const imageType = type ?? (this.renderer() === 'svg' ? 'svg' : 'png');
    const copy = lib.init(this.doc.createElement('div'), buildNeuralEChartsTheme(palette), {
      renderer: imageType === 'svg' ? 'svg' : 'canvas',
      width: instance.getWidth(),
      height: instance.getHeight(),
      devicePixelRatio: options.pixelRatio ?? 2,
      locale: createEChartsLocale(this.locale) as never,
    });
    try {
      copy.setOption({
        ...keepChartState(instance, this.resolvedOption()),
        animation: false,
        backgroundColor: options.background ?? palette.surface,
      });
      return copy.getDataURL({ type: imageType, pixelRatio: options.pixelRatio ?? 2 });
    } finally {
      copy.dispose();
    }
  }

  /** Downloads the chart as an image. The name has no extension. */
  downloadImage(fileName = 'chart', type: 'png' | 'svg' = 'png', options?: NChartImageOptions): void {
    const url = this.exportDataUrl(type, options);
    if (!url) return;
    const link = this.doc.createElement('a');
    link.href = url;
    link.download = `${fileName}.${type}`;
    link.click();
  }

  /** Marks a data point, such as the one of a list next to the chart. `null` marks none. */
  highlightPoint(dataIndex: number | null, seriesIndex = 0): void {
    const instance = this.chartInstance();
    instance?.dispatchAction({ type: 'downplay', seriesIndex });
    if (dataIndex !== null) instance?.dispatchAction({ type: 'highlight', seriesIndex, dataIndex });
  }

  /** Loads ECharts, also after an error. */
  protected load(): void {
    this.failed.set(false);
    loadNeuralECharts(this.globalConfig.loadModules).then(
      (lib) => {
        if (!this.destroyRef.destroyed) this.echartsLib.set(lib);
      },
      (error: unknown) => {
        if (this.destroyRef.destroyed) return;
        this.failed.set(true);
        this.errorHandler.handleError(error);
      },
    );
  }

  private createInstance(lib: typeof EChartsCore, renderer: NChartRenderer): EChartsType {
    const theme = buildNeuralEChartsTheme(this.activePalette());
    const instance = lib.init(this.canvasHost().nativeElement, theme, {
      renderer,
      locale: createEChartsLocale(this.locale) as never,
    });
    instance.on('click', (params: Record<string, unknown>) => {
      if (params['componentType'] === 'series') this.emitPoint(params);
    });
    this.width.set(this.canvasHost().nativeElement.clientWidth || undefined);
    this.lastShape = '';
    this.lastTheme = JSON.stringify(theme);
    this.chartInstance.set(instance);
    this.chartReady.emit({ instance, renderer, theme: this.resolvedTheme() });
    return instance;
  }

  private draw(instance: EChartsType, option: NChartOption, theme: Record<string, unknown>): void {
    const shape = describeOptionShape(option);
    const themeKey = JSON.stringify(theme);
    const isNewTheme = themeKey !== this.lastTheme;
    // With the same keys, ECharts merges the values, so they move from the old to the new ones.
    // A new theme starts again from the option, without what the person chose.
    const canMerge = shape === this.lastShape && !isNewTheme;
    const next = canMerge ? option : keepChartState(instance, option);
    if (isNewTheme && this.lastShape) instance.setTheme(theme, { silent: true });
    this.lastTheme = themeKey;
    this.lastShape = shape;
    instance.setOption(next, { notMerge: !canMerge, lazyUpdate: false });
    this.reading = null;
  }

  private emitPoint(params: Record<string, unknown>): void {
    this.pointClick.emit({
      seriesName: String(params['seriesName'] ?? ''),
      name: String(params['name'] ?? ''),
      dataIndex: Number(params['dataIndex'] ?? -1),
      seriesIndex: Number(params['seriesIndex'] ?? -1),
      value: params['value'],
      rawEvent: params,
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    const table = this.table();
    if (!table || event.altKey || event.ctrlKey || event.metaKey) return;
    const last = table.rows.length - 1;
    const columns = table.columns.length;
    const current = this.reading;
    let { row, column } = current ?? { row: -1, column: 0 };

    if (event.key === 'Escape' && current) {
      this.stopReading();
      event.stopPropagation();
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      const point = current && table.rows[row].points[column];
      if (!point) return;
      event.preventDefault();
      const series = this.seriesAt(point.seriesIndex);
      const item = (series['data'] as unknown[])[point.dataIndex];
      this.emitPoint({
        ...point,
        seriesName: series['name'],
        name: table.rows[row].label,
        value: item && typeof item === 'object' && 'value' in item ? item.value : item,
      });
      return;
    }
    if (event.key === 'ArrowRight') row = Math.min(last, row + 1);
    else if (event.key === 'ArrowLeft') row = row < 0 ? last : Math.max(0, row - 1);
    else if (event.key === 'Home') row = 0;
    else if (event.key === 'End') row = last;
    else if (event.key === 'ArrowDown' && columns > 1) column = Math.min(columns - 1, column + 1);
    else if (event.key === 'ArrowUp' && columns > 1) column = Math.max(0, column - 1);
    else return;

    event.preventDefault();
    this.reading = { row: Math.max(0, row), column };
    this.showReading();
  }

  /** Shows the tooltip of the current value and says it. */
  private showReading(): void {
    const table = this.table();
    const instance = this.chartInstance();
    if (!table || !instance || !this.reading) return;
    const { row, column } = this.reading;
    const { label, values, points } = table.rows[row];
    instance.dispatchAction({ type: 'downplay' });
    const point = points[column] ?? points.find((candidate) => candidate !== null);
    if (point) {
      instance.dispatchAction({ type: 'showTip', ...point });
      instance.dispatchAction({ type: 'highlight', ...point });
    } else {
      instance.dispatchAction({ type: 'hideTip' });
    }
    this.announcement.set(`${label}, ${table.columns[column]}: ${values[column] ?? this.text.noValue}`);
  }

  protected stopReading(): void {
    if (!this.reading) return;
    this.reading = null;
    this.announcement.set('');
    this.chartInstance()?.dispatchAction({ type: 'hideTip' });
    this.chartInstance()?.dispatchAction({ type: 'downplay' });
  }

  private seriesAt(index: number): Record<string, unknown> {
    const series = this.resolvedOption()['series'];
    return (Array.isArray(series) ? series[index] : series) as Record<string, unknown>;
  }

  private formatDate(value: string | number): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    const hasTime = date.getHours() + date.getMinutes() > 0 && !/^\d{4}-\d{2}-\d{2}$/.test(String(value));
    return new Intl.DateTimeFormat(this.locale, {
      dateStyle: 'medium',
      ...(hasTime ? { timeStyle: 'short' } : {}),
      ...(/^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? { timeZone: 'UTC' } : {}),
    }).format(date);
  }

  private watchTheme(): void {
    this.syncDetectedTheme();
    const win = this.doc.defaultView;

    if (typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(() => this.syncDetectedTheme());
      const options = { attributes: true, attributeFilter: THEME_ATTRIBUTES };
      observer.observe(this.doc.documentElement, options);
      const scope = findChartThemeScope(this.hostRef.nativeElement);
      if (scope && scope !== this.doc.documentElement) observer.observe(scope, options);
      this.destroyRef.onDestroy(() => observer.disconnect());
    }

    if (typeof win?.matchMedia !== 'function') return;
    const watch = (query: string, change: (matches: boolean) => void) => {
      const media = win.matchMedia(query);
      const listener = () => change(media.matches);
      listener();
      media.addEventListener('change', listener);
      this.destroyRef.onDestroy(() => media.removeEventListener('change', listener));
    };
    watch('(prefers-reduced-motion: reduce)', (matches) => this.reducedMotion.set(matches));
    watch('(prefers-color-scheme: dark)', () => this.syncDetectedTheme());
  }

  private syncDetectedTheme(): void {
    this.detectedTheme.set(detectHostChartTheme(this.doc, this.hostRef.nativeElement));
    this.themeTick.update((n) => n + 1);
  }
}
