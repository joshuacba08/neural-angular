import type * as EChartsCore from 'echarts/core';

let registered = false;
let corePromise: Promise<typeof EChartsCore> | null = null;

/**
 * Lazily loads `echarts/core` with tree-shakeable chart modules and both
 * SVG + Canvas renderers. Safe to import on the server; only executes in the browser.
 */
export async function loadNeuralECharts(): Promise<typeof EChartsCore> {
  if (!corePromise) {
    corePromise = Promise.all([
      import('echarts/core'),
      import('echarts/charts'),
      import('echarts/components'),
      import('echarts/renderers'),
    ]).then(([echarts, charts, components, renderers]) => {
      if (!registered) {
        echarts.use([
          charts.LineChart,
          charts.BarChart,
          charts.PieChart,
          charts.GaugeChart,
          charts.ScatterChart,
          charts.RadarChart,
          charts.HeatmapChart,
          charts.TreemapChart,
          charts.CandlestickChart,
          components.TitleComponent,
          components.TooltipComponent,
          components.LegendComponent,
          components.GridComponent,
          components.PolarComponent,
          components.RadarComponent,
          components.VisualMapComponent,
          components.DataZoomComponent,
          components.MarkAreaComponent,
          components.MarkLineComponent,
          components.MarkPointComponent,
          components.AxisPointerComponent,
          renderers.SVGRenderer,
          renderers.CanvasRenderer,
        ]);
        registered = true;
      }
      return echarts;
    });
  }

  return corePromise;
}
