export interface ChartNavItem {
  label: string;
  href: string;
  icon: string;
  badge?: string;
  badgeTone?: 'new' | 'updated';
  scenarioId?: string;
}

export interface ChartNavGroup {
  title: string;
  items: ChartNavItem[];
}

export interface ChartScenarioMeta {
  id: string;
  tabLabel: string;
  title: string;
  subtitle: string;
  caption: string;
  supportsStream?: boolean;
  angularCode: string;
}

export const chartScenarios: ChartScenarioMeta[] = [
  {
    id: 'line',
    tabLabel: 'LINE',
    title: 'Release-room health index',
    subtitle: 'Four launch metrics indexed to 100; shaded windows mark beta, pricing, and enterprise rollout phases.',
    caption: 'Multi-series smooth & dashed lines with markArea rollout bands, callout annotations, and indexed baseline.',
    supportsStream: true,
    angularCode: `<n-chart
  title="Release-room health index"
  subtitle="Four launch metrics indexed to 100; shaded windows mark rollout phases."
  [categories]="months"
  [renderer]="renderer()"
  height="420px"
>
  <n-chart-series name="Expansion ARR" type="line" [data]="arr" color="#7b5cf6" [area]="true" />
  <n-chart-series name="Activation rate" type="line" [data]="activation" color="#4285f4" />
  <n-chart-series name="Week 8 retention" type="line" [data]="retention" color="#34a853" lineStyle="dashed" />
  <n-chart-series name="Support risk" type="line" [data]="risk" color="#ea4335" lineStyle="dotted" />
  <n-chart-band label="Public beta" from="May 24" to="Aug 24" color="#06b6d4" />
  <n-chart-band label="Usage pricing" from="Oct 24" to="Jan 25" color="#7b5cf6" />
  <n-chart-band label="Enterprise rollout" from="Feb 25" to="May 25" color="#4285f4" />
  <n-chart-annotation label="Pricing lift" sublabel="+105 pts" [coord]="['Nov 24', 205]" seriesName="Expansion ARR" />
  <n-chart-reference-line label="Indexed baseline" [value]="100" />
</n-chart>`,
  },
  {
    id: 'range-area',
    tabLabel: 'RANGE AREA',
    title: 'Model latency P50–P95 confidence envelope',
    subtitle: 'Stacked upper/lower quantile band with median inference trajectory across hourly edge traffic.',
    caption: 'Confidence intervals built with stacked transparent base + shaded upper envelope and median line.',
    supportsStream: true,
    angularCode: `<n-chart
  title="Model latency P50–P95 confidence envelope"
  [options]="rangeAreaOption()"
  [renderer]="renderer()"
  height="420px"
/>`,
  },
  {
    id: 'bar',
    tabLabel: 'BAR',
    title: 'Edge cache hit volume by region',
    subtitle: 'Grouped multi-region comparison across SWR hits, origin SSR renders, and static prerenders.',
    caption: 'Rounded bar series with interactive legend filtering and axis shadow pointer.',
    angularCode: `<n-chart
  title="Edge cache hit volume by region"
  [categories]="regions"
  [renderer]="renderer()"
  height="420px"
>
  <n-chart-series name="Prerendered" type="bar" [data]="prerender" color="#7b5cf6" [barMaxWidth]="22" />
  <n-chart-series name="SWR Cache" type="bar" [data]="swr" color="#4285f4" [barMaxWidth]="22" />
  <n-chart-series name="Dynamic SSR" type="bar" [data]="ssr" color="#34a853" [barMaxWidth]="22" />
</n-chart>`,
  },
  {
    id: 'waterfall',
    tabLabel: 'WATERFALL',
    title: 'Quarterly ARR bridge ($k)',
    subtitle: 'Step-by-step variance from opening ARR through new business, expansion, churn, and net close.',
    caption: 'Stacked helper-offset waterfall highlighting positive growth, contraction, and net totals.',
    angularCode: `<n-chart
  title="Quarterly ARR bridge ($k)"
  [options]="waterfallOption()"
  [renderer]="renderer()"
  height="420px"
/>`,
  },
  {
    id: 'pie',
    tabLabel: 'PIE',
    title: 'Inference token mix by workload',
    subtitle: 'Proportional donut distribution with rounded segment borders and dynamic hover focus.',
    caption: 'Donut breakdown with custom center KPI readout and crisp percentage labels.',
    angularCode: `<n-chart
  title="Inference token mix by workload"
  [options]="donutOption()"
  [renderer]="renderer()"
  height="420px"
/>`,
  },
  {
    id: 'gauge',
    tabLabel: 'GAUGE',
    title: 'Edge cluster SLO & saturation gauges',
    subtitle: 'Live multi-dial telemetry for availability SLO, GPU saturation, and cache hit efficiency.',
    caption: 'Circular progress gauges with rounded caps and tabular monospace readouts.',
    supportsStream: true,
    angularCode: `<n-chart
  title="Edge cluster SLO & saturation gauges"
  [options]="gaugeOption()"
  [renderer]="renderer()"
  height="420px"
/>`,
  },
  {
    id: 'scatter',
    tabLabel: 'SCATTER',
    title: 'Model quality vs. P95 latency frontier',
    subtitle: 'Bubble size encodes cost per 1M tokens across reasoning, vision, and edge-fast model tiers.',
    caption: 'Multi-dimensional scatter/bubble plot with Pareto frontier reference line.',
    angularCode: `<n-chart
  title="Model quality vs. P95 latency frontier"
  [options]="scatterOption()"
  [renderer]="renderer()"
  height="420px"
/>`,
  },
  {
    id: 'radar',
    tabLabel: 'RADAR',
    title: 'Framework benchmark scorecard',
    subtitle: 'Six-axis comparison covering SSR TTFB, hydration speed, bundle weight, a11y, DX, and security.',
    caption: 'Multi-polygon radar with soft translucent fills and custom indicator axes.',
    angularCode: `<n-chart
  title="Framework benchmark scorecard"
  [options]="radarOption()"
  [renderer]="renderer()"
  height="420px"
/>`,
  },
  {
    id: 'polar',
    tabLabel: 'POLAR',
    title: '24-hour global request clock',
    subtitle: 'Radial distribution of API traffic intensity across UTC hours for Americas, EMEA, and APAC.',
    caption: 'Polar coordinate stacked bar/area plot for cyclical time-of-day telemetry.',
    angularCode: `<n-chart
  title="24-hour global request clock"
  [options]="polarOption()"
  [renderer]="renderer()"
  height="420px"
/>`,
  },
  {
    id: 'heatmap',
    tabLabel: 'HEATMAP',
    title: 'Canary probe throughput (Day × Hour)',
    subtitle: 'Continuous visualMap matrix revealing peak traffic corridors across a 7-day release window.',
    caption: '2D cartesian heatmap with interactive continuous VisualMap legend.',
    angularCode: `<n-chart
  title="Canary probe throughput (Day × Hour)"
  [options]="heatmapOption()"
  [renderer]="renderer()"
  height="420px"
/>`,
  },
  {
    id: 'treemap',
    tabLabel: 'TREEMAP',
    title: 'Production bundle footprint (KB gzip)',
    subtitle: 'Hierarchical treemap with click-to-zoom drilldown across Angular runtime, UI, Flow, and Charts.',
    caption: 'Interactive hierarchical treemap with breadcrumb drilldown and hover emphasis.',
    angularCode: `<n-chart
  title="Production bundle footprint (KB gzip)"
  [options]="treemapOption()"
  [renderer]="renderer()"
  height="420px"
/>`,
  },
  {
    id: 'candlestick',
    tabLabel: 'CANDLESTICK',
    title: 'Compute spot index (OHLC + MA7)',
    subtitle: 'Financial candlestick chart with moving-average overlay and interactive inside + slider DataZoom.',
    caption: 'OHLC candlestick + moving average line + mousewheel/slider zoom from the same SVG/Canvas API.',
    angularCode: `<n-chart
  title="Compute spot index (OHLC + MA7)"
  [options]="candlestickOption()"
  [renderer]="renderer()"
  height="420px"
/>`,
  },
  {
    id: 'combo',
    tabLabel: 'COMBO',
    title: 'Monthly active workspaces vs. net margin %',
    subtitle: 'Dual-axis combination pairing volume bars on the left axis with margin % trajectory on the right.',
    caption: 'Compound dual-axis chart mixing bar volume and smooth percentage line.',
    angularCode: `<n-chart
  title="Monthly active workspaces vs. net margin %"
  [categories]="months"
  [renderer]="renderer()"
  height="420px"
>
  <n-chart-series name="Active Workspaces" type="bar" [data]="workspaces" color="#4285f4" [barMaxWidth]="26" />
  <n-chart-series name="Net Margin %" type="line" [data]="margin" color="#d946ef" [yAxisIndex]="1" />
</n-chart>`,
  },
  {
    id: 'synced',
    tabLabel: 'SYNCED',
    title: 'Synchronized edge latency & throughput',
    subtitle: 'Hover either chart — crosshairs, tooltips, and highlights stay locked via <n-synced-charts>.',
    caption: 'Two independent <n-chart> instances connected declaratively with <n-synced-charts group="edge-telemetry">.',
    supportsStream: true,
    angularCode: `<n-synced-charts group="edge-telemetry">
  <n-chart title="Edge P95 Latency (ms)" [options]="latencyOption()" [renderer]="renderer()" height="210px" />
  <n-chart title="Requests / sec" [options]="rpsOption()" [renderer]="renderer()" height="210px" />
</n-synced-charts>`,
  },
  {
    id: '3d-surface',
    tabLabel: '3D SURFACE',
    title: '3D surface (experimental)',
    subtitle: 'Sample 48×48 elevation mesh with WebGL2 lighting.',
    caption: 'Experimental: this one is a sample shape, and the code shows your data. Drag it or use the arrow keys to turn it, and Ctrl with the wheel to zoom. Without WebGL2, <n-chart-3d> draws the same shape with less detail.',
    supportsStream: true,
    angularCode: `import { NChart3D } from '@neuralangular/angular-charts';

<n-chart-3d
  type="surface"
  title="Response time by hour and region"
  palette="neural"
  [values]="[[120, 90, 140], [80, 60, 110], [95, 70, 180]]"
  [rowLabels]="['Americas', 'EMEA', 'APAC']"
  [columnLabels]="['8:00', '12:00', '16:00']"
  [autoRotate]="false"
  height="440px"
/>`,
  },
  {
    id: '3d-bar',
    tabLabel: '3D BAR',
    title: '3D bars (experimental)',
    subtitle: 'Sample 7×7 columns with WebGL2 lighting.',
    caption: 'Experimental: this one is a sample shape, and the code shows your data. Drag it or use the arrow keys to turn it, and Ctrl with the wheel to zoom.',
    supportsStream: true,
    angularCode: `import { NChart3D } from '@neuralangular/angular-charts';

<n-chart-3d
  type="bar"
  title="Orders by day and store"
  palette="neural"
  [values]="[[12, 30, 24], [18, 22, 41]]"
  [rowLabels]="['North', 'South']"
  [columnLabels]="['Mon', 'Tue', 'Wed']"
  [autoRotate]="false"
  height="440px"
/>`,
  },
  {
    id: '3d-globe',
    tabLabel: '3D GLOBE',
    title: '3D globe (experimental)',
    subtitle: 'Sample sphere with points and animated arcs.',
    caption: 'Experimental: this one shows sample places, and the code shows yours. Drag it or use the arrow keys to turn it, and Ctrl with the wheel to zoom.',
    supportsStream: true,
    angularCode: `import { NChart3D } from '@neuralangular/angular-charts';

<n-chart-3d
  type="globe"
  title="Shipments"
  palette="neural"
  [places]="[
    { label: 'Lima', lat: -12, lon: -77, value: 40 },
    { label: 'Madrid', lat: 40.4, lon: -3.7, value: 65 }
  ]"
  [routes]="[[0, 1]]"
  height="440px"
/>`,
  },
];

export const chartsNavGroups: ChartNavGroup[] = [
  {
    title: 'Charts Docs',
    items: [
      { label: 'Overview & Showcase', href: '/charts', icon: 'bar-chart-3', badge: '17', badgeTone: 'new' },
      { label: 'Dashboard Blueprints', href: '/charts/blueprints', icon: 'sparkles', badge: '6', badgeTone: 'new' },
      { label: 'Dashboard Widgets', href: '/charts/widgets', icon: 'layout-grid', badge: 'New', badgeTone: 'new' },
      { label: 'Setup & Compound API', href: '/charts/setup', icon: 'book-open' },
    ],
  },
  {
    title: '3D (Experimental)',
    items: [
      { label: '3D Surface', href: '/charts?scenario=3d-surface', icon: 'box', badge: '3D', badgeTone: 'new', scenarioId: '3d-surface' },
      { label: '3D Bars', href: '/charts?scenario=3d-bar', icon: 'cuboid', badge: '3D', badgeTone: 'new', scenarioId: '3d-bar' },
      { label: '3D Globe', href: '/charts?scenario=3d-globe', icon: 'globe', badge: '3D', badgeTone: 'new', scenarioId: '3d-globe' },
    ],
  },
  {
    title: 'Chart Families',
    items: [
      { label: 'Line & Area', href: '/charts?scenario=line', icon: 'trending-up', scenarioId: 'line' },
      { label: 'Range Area', href: '/charts?scenario=range-area', icon: 'activity', scenarioId: 'range-area' },
      { label: 'Column & Bar', href: '/charts?scenario=bar', icon: 'bar-chart-2', scenarioId: 'bar' },
      { label: 'Waterfall', href: '/charts?scenario=waterfall', icon: 'align-end-horizontal', scenarioId: 'waterfall' },
      { label: 'Pie & Donut', href: '/charts?scenario=pie', icon: 'pie-chart', scenarioId: 'pie' },
      { label: 'Gauge', href: '/charts?scenario=gauge', icon: 'gauge', badge: 'Live', badgeTone: 'new', scenarioId: 'gauge' },
      { label: 'Scatter & Bubble', href: '/charts?scenario=scatter', icon: 'scatter-chart', scenarioId: 'scatter' },
      { label: 'Radar', href: '/charts?scenario=radar', icon: 'hexagon', scenarioId: 'radar' },
      { label: 'Polar', href: '/charts?scenario=polar', icon: 'compass', scenarioId: 'polar' },
      { label: 'Heatmap', href: '/charts?scenario=heatmap', icon: 'grid-3x3', scenarioId: 'heatmap' },
      { label: 'Treemap', href: '/charts?scenario=treemap', icon: 'layout-dashboard', scenarioId: 'treemap' },
      { label: 'Candlestick & OHLC', href: '/charts?scenario=candlestick', icon: 'candlestick-chart', scenarioId: 'candlestick' },
      { label: 'Combo (Dual Axis)', href: '/charts?scenario=combo', icon: 'layers', scenarioId: 'combo' },
      { label: 'Synced Charts', href: '/charts?scenario=synced', icon: 'link-2', badge: 'Sync', badgeTone: 'updated', scenarioId: 'synced' },
    ],
  },
];
