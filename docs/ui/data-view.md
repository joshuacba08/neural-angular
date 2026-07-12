# NDataView

`NDataView` switches between grid and list templates for the same data set.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped                           |
| Source           | `packages/ui/src/data-view`       |

## Import

```ts
import { NDataView, NGridItem, NListItem } from '@neuralangular/angular-ui';
```

## API

| Input/model | Type               | Default  |
| ----------- | ------------------ | -------- |
| `data`      | `readonly any[]`   | `[]`     |
| `layout`    | `'grid' \| 'list'` | `'grid'` |
| `dataKey`   | `string`           | `'id'`   |

| Directive   | Selector      | Purpose                     |
| ----------- | ------------- | --------------------------- |
| `NGridItem` | `[nGridItem]` | Template used in grid mode. |
| `NListItem` | `[nListItem]` | Template used in list mode. |

## Example

```html
<n-data-view [data]="models" [(layout)]="viewLayout">
  <ng-template nGridItem let-item>
    <n-card>{{ item.name }}</n-card>
  </ng-template>

  <ng-template nListItem let-item>
    <n-card-row>
      <n-card-row-body>
        <n-card-row-title>{{ item.name }}</n-card-row-title>
      </n-card-row-body>
    </n-card-row>
  </ng-template>
</n-data-view>
```

## Related Components

- `NCard`
- `NCardRow`
- `NTable`
