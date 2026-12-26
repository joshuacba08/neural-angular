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

## Data and axes

The x axis depends on the data: names with `categories`, dates with `[['2026-05-01', 5]]`, and numbers with `[[1.5, 5]]`. `xAxisType` chooses another one.

```html
<n-chart
  title="Sales by store"
  horizontal
  [categories]="['Barcelona', 'Lima', 'Madrid']"
  [valueFormat]="{ style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }"
>
  <n-chart-series name="Sales" type="bar" [data]="[5200, 9100, 7400]" showValues />
  <n-chart-reference-line label="Goal" [value]="10000" />
</n-chart>
```

- `valueFormat` takes the options of `Intl.NumberFormat`, or a function.
- A series with `yAxisIndex="1"` uses a second axis, which `secondaryYAxisName` names.
- `patterns` adds a pattern to each color, for people who do not see the difference.
- When the data changes, the hidden series and the zoom stay as they were.

## Raw ECharts options

`options` takes any ECharts option, with the texts, lines and colors of the theme. It also takes a function that gets the colors: `(palette) => option`. `optionOverrides` merges the series and axes by position.

Load the ECharts modules that are not included, such as Sankey, in the provider:

```ts
provideNeuralCharts({
  loadModules: async () => [(await import('echarts/charts')).SankeyChart],
});
```

## Export

`chart.downloadImage('sales')` downloads a PNG, and `chart.exportDataUrl('svg')` returns a data URL. Both renderers export both types. The background is the one of the theme, or `{ background: 'transparent' }`.

## Accessibility

- The arrow keys read the values, with the tooltip and an announcement. Enter emits `pointClick`.
- Screen readers get the data as a table. With more than 200 rows, it has the first, last, lowest and highest values. A tree map gives its first level. For the types of chart that it cannot read, such as Sankey, describe the data in `ariaLabel`.
- Charts do not move if the user prefers reduced motion.

## Languages

Numbers and dates follow `LOCALE_ID`. `provideNChartsMessages()` changes the texts:

```ts
providers: [
  { provide: LOCALE_ID, useValue: 'es' },
  provideNChartsMessages(N_CHARTS_MESSAGES_ES),
];
```

## 3D Charts (experimental)

`<n-chart-3d>` draws a surface, bars, or a globe with WebGL2.

```html
<n-chart-3d
  type="bar"
  title="Orders by day and store"
  [values]="[[12, 30, 24], [18, 22, 41]]"
  [rowLabels]="['North', 'South']"
  [columnLabels]="['Mon', 'Tue', 'Wed']"
  [autoRotate]="false"
/>

<n-chart-3d
  type="globe"
  title="Shipments"
  [places]="[{ label: 'Lima', lat: -12, lon: -77 }, { label: 'Madrid', lat: 40.4, lon: -3.7 }]"
  [routes]="[[0, 1]]"
/>
```

Without data, it shows a sample shape. People drag it or use the arrow keys to turn it. The plus and minus keys zoom, and so does the wheel with Ctrl or after a click. Without WebGL2, it draws the same chart with less detail. `mountNeuralChart3D()` mounts it without Angular.

## Dashboard Widget Organisms

Ready-to-compose Bento dashboard cards with automatic Dark & Light `--n-*` token support. They take `valueFormat`, `headingLevel`, `theme` and your buttons with `nChartCardAction`:

- `NChartCard` (`<n-chart-card>`) — Composable card shell with header, optional gradient accent header, KPI + delta pill, actions, and footer slots.
- `NKpiChartCard` (`<n-kpi-chart-card>`) — Executive KPI metric card with trend badge and smooth area sparkline.
- `NCapsuleBarCard` (`<n-capsule-bar-card>`) — Rounded capsule bar chart with full-height background tracks, highlighted peak column, and dashed target/MAX guardrail line.
- `NRingQuotaCard` (`<n-ring-quota-card>`) — Donut ring quota widget with centered metric readout and a legend that marks its segment.
- `NRankedBarCard` (`<n-ranked-bar-card>`) — Ranked horizontal capsule bars for regional throughput, leaderboards, and top breakdowns.
- `NActivityMatrixCard` (`<n-activity-matrix-card>`) — Contribution / deployment heat matrix with buttons for the period, a text for each cell, and intensity legend.
