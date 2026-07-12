# NOrgChart

`NOrgChart` renders hierarchical people, teams, or system relationships. Nodes can be arranged horizontally or vertically and styled per node.

## Status

| Item             | Status                                             |
| ---------------- | -------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                  |
| Public import    | Root package entry only                            |
| Component status | Shipped                                            |
| Source           | `packages/ui/src/org-chart/org-chart.component.ts` |

## Import

```ts
import { NOrgChart, type NOrgChartNode } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

### `NOrgChart`

| Input        | Type              | Default | Description                       |
| ------------ | ----------------- | ------- | --------------------------------- |
| `data`       | `NOrgChartNode[]` | `[]`    | Root chart nodes.                 |
| `boxSpacing` | `number`          | `22`    | Horizontal spacing between boxes. |
| `levelGap`   | `number`          | `20`    | Gap between hierarchy levels.     |
| `childGap`   | `number`          | `18`    | Gap for vertical child chains.    |

### `NOrgChartNode`

```ts
interface NOrgChartNode {
  label: string;
  role?: string;
  styleClass?: string;
  inlineStyle?: string;
  labelStyle?: string;
  children?: NOrgChartNode[];
  layout?: 'horizontal' | 'vertical';
}
```

## Example

```html
<n-org-chart [data]="org" [boxSpacing]="28" />
```

```ts
org: NOrgChartNode[] = [
  {
    label: 'Platform',
    role: 'Team',
    children: [
      { label: 'Runtime', role: 'Squad' },
      { label: 'Design System', role: 'Squad' },
    ],
  },
];
```

## Notes

- Wrap wide charts in horizontal scroll containers on small screens.
- Prefer `styleClass` over `inlineStyle` for maintainable theming.
- Keep labels concise so chart boxes remain balanced.
