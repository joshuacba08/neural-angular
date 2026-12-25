# NBreadcrumb

`NBreadcrumb` renders hierarchical navigation paths with optional icons, separators, disabled items, active styling, and item click events.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped                           |
| Source           | `packages/ui/src/breadcrumb`      |

## Import

```ts
import { NBreadcrumb, type NBreadcrumbItem } from '@neuralangular/angular-ui';
```

## API

| Input            | Type                            | Default        |
| ---------------- | ------------------------------- | -------------- |
| `items`          | `NBreadcrumbItem[]`             | Required       |
| `separator`      | `'chevron' \| 'slash' \| 'dot'` | `'chevron'`    |
| `activeGradient` | `boolean`                       | `false`        |
| `ariaLabel`      | `string`                        | `'Breadcrumb'` |

| Output      | Type                                                     |
| ----------- | -------------------------------------------------------- |
| `itemClick` | `{ item: NBreadcrumbItem; index: number; event: Event }` |

```ts
interface NBreadcrumbItem {
  label?: string;
  /** Name of an item that only shows an icon. */
  ariaLabel?: string;
  icon?: string;
  url?: string;
  disabled?: boolean;
}
```

## Example

```html
<n-breadcrumb
  [items]="items"
  separator="chevron"
  [activeGradient]="true"
  (itemClick)="handleBreadcrumbClick($event)"
/>
```

## Related Components

- `NIcon`
- `NSidebarItem`
- `NTabs`
