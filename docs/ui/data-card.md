# NDataCard And Charts

`NDataCard` displays entity metadata as label/value rows and can host lightweight chart primitives such as bars, donuts, sparklines, and an ECharts wrapper.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped                           |
| Source           | `packages/ui/src/data-card`       |

## Import

```ts
import {
  NBarChart,
  NDataCard,
  NDonutChart,
  NECharts,
  NSparkline,
  type NDataCardItem,
  type NDonutSegment,
} from '@neuralangular/angular-ui';
```

## NDataCard API

| Input         | Type                                    | Default         |
| ------------- | --------------------------------------- | --------------- |
| `title`       | `string \| undefined`                   | `undefined`     |
| `description` | `string \| undefined`                   | `undefined`     |
| `icon`        | `string \| undefined`                   | `undefined`     |
| `variant`     | `'default' \| 'outlined' \| 'gradient'` | `'default'`     |
| `density`     | `'comfortable' \| 'compact'`            | `'comfortable'` |
| `items`       | `readonly NDataCardItem[]`              | `[]`            |
| `interactive` | `boolean`                               | `false`         |

```ts
interface NDataCardItem {
  label: string;
  value: string | number;
  icon?: string;
  status?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
}
```

## Chart APIs

| Component     | Key inputs                               |
| ------------- | ---------------------------------------- |
| `NBarChart`   | `data`, `height`, `gridLines`, `labels`  |
| `NDonutChart` | `segments`, `centerValue`, `centerLabel` |
| `NSparkline`  | `points`, `variant`                      |
| `NECharts`    | `options`, `height`, `theme`             |

## Example

```html
<n-data-card
  title="Real-ESRGAN x4"
  description="Video enhancement model"
  icon="sparkles"
  [items]="modelItems"
/>

<n-data-card variant="gradient">
  <n-bar-chart [data]="gpuHistory" [labels]="{ start: '-2 min', end: 'now' }" />
</n-data-card>
```

## Related Components

- `NMetricCard`
- `NStatCard`
- `NTable`
