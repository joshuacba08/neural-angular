# @neuralangular/angular-charts

Unified Angular charting system powered by **Apache ECharts 6** (`echarts/core`) with dual **SVG & Canvas** rendering from the same Angular Signals API, automatic `--n-*` Dark/Light theming, SSR-safe browser hydration, compound declarative directives, and synced chart groups.

## Installation

```bash
pnpm add @neuralangular/angular-charts echarts
```

Peer dependencies:

- `@angular/core` `^21.0.0 || ^22.0.0`
- `@angular/common` `^21.0.0 || ^22.0.0`
- `echarts` `^6.0.0`

## Quick Start

```ts
import { ApplicationConfig } from '@angular/core';
import { provideNeuralCharts } from '@neuralangular/angular-charts';

export const appConfig: ApplicationConfig = {
  providers: [
    provideNeuralCharts({
      renderer: 'svg', // or 'canvas'
      theme: 'auto',   // tracks data-n-theme / data-site-theme automatically
      palette: 'neural', // 'neural' | 'ocean' (enterprise blue) | 'emerald'
    }),
  ],
};
```

### Compound Angular Template API

```html
<n-chart
  title="Release-room health index"
  subtitle="Four launch metrics indexed to 100; shaded windows mark rollout phases."
  [categories]="months"
  [renderer]="renderer()"
  height="380px"
>
  <n-chart-series name="Expansion ARR" type="line" [data]="arr" color="#7b5cf6" [area]="true" />
  <n-chart-series name="Activation rate" type="line" [data]="activation" color="#4285f4" />
  <n-chart-series name="Week 8 retention" type="line" [data]="retention" color="#34a853" lineStyle="dashed" />
  <n-chart-band label="Public beta" from="May 2024" to="Aug 2024" color="#06b6d4" />
  <n-chart-band label="Enterprise rollout" from="Feb 2025" to="May 2025" color="#7b5cf6" />
  <n-chart-reference-line label="Indexed baseline" [value]="100" />
</n-chart>
```

### Synced Charts

```html
<n-synced-charts group="edge-telemetry">
  <n-chart [options]="latencyOption()" [renderer]="renderer()" height="220px" />
  <n-chart [options]="rpsOption()" [renderer]="renderer()" height="220px" />
</n-synced-charts>
```

## Supported Chart Families (SVG & Canvas)

- Line & Area (bands, callouts, baselines, LTTB decimation)
- Range Area
- Column & Bar (grouped, stacked, horizontal)
- Waterfall
- Pie & Donut
- Gauge
- Scatter & Bubble
- Radar
- Polar
- Heatmap
- Treemap
- Candlestick & OHLC
- Combo (dual-axis Line + Bar + Area)
- Synced Charts (`<n-synced-charts>`)

## 3D Charts (experimental)

`<n-chart-3d>` draws a surface, bars, or a globe with WebGL2. People drag it to turn it and use the wheel to zoom.

```html
<n-chart-3d type="globe" palette="emerald" title="Sample globe" [streaming]="false" height="420px" />
```

It shows sample shapes and does not take your data yet. Without WebGL2, it shows a short text instead of the chart. `mountNeuralChart3D()` mounts the same chart without Angular.

## Dashboard Widget Organisms

Ready-to-compose Bento dashboard cards with automatic Dark & Light `--n-*` token support:

- `NChartCard` (`<n-chart-card>`) — Composable card shell with header, optional gradient accent header, KPI + delta pill, actions, and footer slots.
- `NKpiChartCard` (`<n-kpi-chart-card>`) — Executive KPI metric card with trend badge and smooth area sparkline.
- `NCapsuleBarCard` (`<n-capsule-bar-card>`) — Rounded capsule bar chart with full-height background tracks, highlighted peak column, and dashed target/MAX guardrail line.
- `NRingQuotaCard` (`<n-ring-quota-card>`) — Donut ring quota widget with centered metric readout and interactive segment legend.
- `NRankedBarCard` (`<n-ranked-bar-card>`) — Ranked horizontal capsule bars for regional throughput, leaderboards, and top breakdowns.
- `NActivityMatrixCard` (`<n-activity-matrix-card>`) — Contribution / deployment heat matrix with interactive period tabs and intensity legend.
