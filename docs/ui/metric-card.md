# NMetricCard

`NMetricCard` is a dashboard metric surface with title, subtitle, icon, value, unit, optional progress, projected extra content, and footer text.

## Status

| Item             | Status                                                 |
| ---------------- | ------------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                      |
| Public import    | Root package entry only                                |
| Component status | Shipped                                                |
| Source           | `packages/ui/src/metric-card/metric-card.component.ts` |

## Import

```ts
import { NMetricCard } from '@neuralangular/angular-ui';
```

## API

| Input      | Type                                                                      | Default     | Description                |
| ---------- | ------------------------------------------------------------------------- | ----------- | -------------------------- |
| `title`    | `string \| undefined`                                                     | `undefined` | Card title.                |
| `subtitle` | `string \| undefined`                                                     | `undefined` | Supporting heading text.   |
| `value`    | `string \| number \| undefined`                                           | `undefined` | Main metric value.         |
| `unit`     | `string \| undefined`                                                     | `undefined` | Unit suffix.               |
| `icon`     | `string \| undefined`                                                     | `undefined` | Optional Neural icon name. |
| `variant`  | `'default' \| 'gradient' \| 'success' \| 'warning' \| 'danger' \| 'info'` | `'default'` | Visual tone.               |
| `progress` | `number \| null`                                                          | `null`      | Optional progress value.   |
| `footer`   | `string \| undefined`                                                     | `undefined` | Footer text.               |

## Example

```html
<n-metric-card
  title="GPU Load"
  subtitle="Worker cluster"
  value="82"
  unit="%"
  icon="activity"
  variant="gradient"
  [progress]="82"
  footer="Updated 12 seconds ago"
/>
```

## Related Components

- `NStatCard`
- `NDataCard`
- `NProgress`
