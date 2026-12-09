import {
  Component,
  DestroyRef,
  ElementRef,
  ErrorHandler,
  ViewChild,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import type { EChartsType } from 'echarts';
import { NeuralThemeService } from '../theme/theme.service.js';

@Component({
  selector: 'n-echarts',
  standalone: true,
  template: `
    <div
      #chartContainer
      class="n-echarts__container"
      [style.height]="height()"
    ></div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .n-echarts__container {
        width: 100%;
        min-width: 100px;
      }
    `,
  ],
})
export class NECharts {
  readonly options = input<any>({});
  readonly height = input<string>('200px');
  readonly theme = input<'light' | 'dark' | undefined>(undefined);

  @ViewChild('chartContainer', { static: true })
  chartContainer!: ElementRef<HTMLDivElement>;

  private readonly themeService = inject(NeuralThemeService);
  private readonly resolvedTheme = computed(
    () => this.theme() ?? this.themeService.resolvedTheme(),
  );
  private readonly echartsModule = signal<typeof import('echarts') | null>(
    null,
  );
  private readonly chartInstance = signal<EChartsType | null>(null);

  constructor() {
    const destroyRef = inject(DestroyRef);
    const errorHandler = inject(ErrorHandler);

    afterNextRender(() => {
      void import('echarts').then(
        (module) => {
          if (!destroyRef.destroyed) {
            this.echartsModule.set(module);
          }
        },
        (error: unknown) => {
          if (!destroyRef.destroyed) {
            errorHandler.handleError(error);
          }
        },
      );
    });

    effect((onCleanup) => {
      const echarts = this.echartsModule();
      if (!echarts) {
        return;
      }

      const container = this.chartContainer.nativeElement;
      const chart = echarts.init(container, this.resolvedTheme());
      const observer =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(() => chart.resize());
      onCleanup(() => {
        observer?.disconnect();
        chart.dispose();
      });
      observer?.observe(container);
      this.chartInstance.set(chart);
    });

    effect(() => {
      const options = this.options();
      if (options) {
        this.chartInstance()?.setOption(options, true);
      }
    });
  }
}
