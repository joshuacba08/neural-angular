# NStatCard

`NStatCard` renders KPI and compact statistic cards with labels, values, units, deltas, trends, optional progress, optional sparkline, and interactive treatment.

## Status

| Item             | Status                                             |
| ---------------- | -------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                  |
| Public import    | Root package entry only                            |
| Component status | Shipped                                            |
| Storybook docs   | `packages/ui/src/stat-card/stat-card.docs.mdx`     |
| Source           | `packages/ui/src/stat-card/stat-card.component.ts` |

## Import

```ts
import { NStatCard } from '@neuralangular/angular-ui';
```

## API

| Input              | Type                                                                     | Default     | Description                                              |
| ------------------ | ------------------------------------------------------------------------ | ----------- | -------------------------------------------------------- |
| `label`            | `string \| undefined`                                                    | `undefined` | Small label above the value.                             |
| `value`            | `string \| number \| undefined`                                          | `undefined` | Main metric value.                                       |
| `unit`             | `string \| undefined`                                                    | `undefined` | Unit suffix shown with the value.                        |
| `description`      | `string \| undefined`                                                    | `undefined` | Supporting text.                                         |
| `icon`             | `string \| undefined`                                                    | `undefined` | Optional Neural icon name.                               |
| `variant`          | `NStatCardVariant`                                                       | `'default'` | Border and value tone.                                   |
| `size`             | `'default' \| 'mini'`                                                    | `'default'` | Full or compact card size.                               |
| `layout`           | `'kpi' \| 'compact'`                                                     | `'kpi'`     | KPI layout or compact layout.                            |
| `trend`            | `'up' \| 'down' \| 'neutral'`                                            | `'neutral'` | Direction used when `trendValue` is provided.            |
| `trendValue`       | `string \| undefined`                                                    | `undefined` | Value used to generate a directional delta.              |
| `delta`            | `string \| undefined`                                                    | `undefined` | Explicit delta label; takes priority over `trendValue`.  |
| `deltaTone`        | `'success' \| 'warning' \| 'neutral' \| 'danger' \| undefined`           | `undefined` | Explicit delta tone.                                     |
| `valueTone`        | `'primary' \| 'accent' \| 'gemini' \| 'success' \| 'plain' \| undefined` | `undefined` | Explicit value tone.                                     |
| `sparkline`        | `readonly number[]`                                                      | `[]`        | Optional sparkline points when no progress is provided.  |
| `sparklineVariant` | `'primary' \| 'accent' \| 'gemini'`                                      | `'primary'` | Sparkline tone.                                          |
| `progress`         | `number \| undefined`                                                    | `undefined` | Optional 0-100 progress bar.                             |
| `interactive`      | `boolean`                                                                | `false`     | Adds pointer cursor and hover treatment where supported. |

## Examples

```html
<n-stat-card
  label="Revenue"
  value="$42.8k"
  delta="+12%"
  deltaTone="success"
  description="Compared with last week"
/>
```

```html
<n-stat-card
  variant="primary"
  label="GPU usage"
  [value]="82"
  unit="%"
  [progress]="82"
/>
```

```html
<n-stat-card
  layout="compact"
  icon="activity"
  label="Jobs"
  value="128"
  trend="up"
  trendValue="9%"
  [interactive]="true"
/>
```

## Usage Notes

- Use `delta` when you need exact copy.
- Use `trend` and `trendValue` when directional prefixes should be generated.
- `progress` takes priority over `sparkline`.
- `size="mini"` uses a compact presentation and does not render every optional region.
- `interactive` is visual only; add real buttons or links for actions.

## Related Components

- `NMetricCard` for dashboard metric compositions.
- `NDataCard` for structured label/value data.
- `NSparkline` for standalone chart usage through data-card exports.
