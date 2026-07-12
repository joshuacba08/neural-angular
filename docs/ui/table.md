# NTable

`NTable` is a standalone semantic table for structured collections. It supports sorting, single or multiple selection, client-side pagination, and custom cell templates.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped MVP primitive             |
| Source           | `packages/ui/src/table`           |

## Import

```ts
import {
  NTable,
  NTemplate,
  type NTableColumn,
  type NTableSortEvent,
} from '@neuralangular/angular-ui';
```

## API

| Input/model          | Type                                   | Default                              |
| -------------------- | -------------------------------------- | ------------------------------------ |
| `columns`            | `readonly NTableColumn[]`              | `[]`                                 |
| `data`               | `readonly any[]`                       | `[]`                                 |
| `density`            | `'comfortable' \| 'compact'`           | `'comfortable'`                      |
| `variant`            | `'default' \| 'bordered' \| 'surface'` | `'default'`                          |
| `emptyTitle`         | `string`                               | `'No data'`                          |
| `emptyDescription`   | `string`                               | `'There are no records to display.'` |
| `sortable`           | `boolean`                              | `false`                              |
| `sortField`          | `string \| null`                       | `null`                               |
| `sortOrder`          | `'asc' \| 'desc' \| null`              | `null`                               |
| `selectionMode`      | `'single' \| 'multiple' \| null`       | `null`                               |
| `selection`          | `any[] \| any`                         | `null`                               |
| `dataKey`            | `string`                               | `'id'`                               |
| `paginator`          | `boolean`                              | `false`                              |
| `rows`               | `number`                               | `10`                                 |
| `first`              | `number`                               | `0`                                  |
| `totalRecords`       | `number \| null`                       | `null`                               |
| `rowsPerPageOptions` | `number[]`                             | `[10, 25, 50]`                       |

| Output | Type              |
| ------ | ----------------- |
| `sort` | `NTableSortEvent` |

```ts
interface NTableColumn<T = Record<string, unknown>> {
  key: keyof T | string;
  label: string;
  align?: 'start' | 'center' | 'end';
  width?: string;
  sortable?: boolean;
  format?: (value: unknown, row: T) => string;
}
```

## Custom Cell Template

```html
<n-table [columns]="columns" [data]="rows">
  <ng-template nTemplate="status" let-value let-row="row">
    <n-badge [variant]="value === 'Done' ? 'success' : 'info'">
      {{ value }}
    </n-badge>
  </ng-template>
</n-table>
```

## Limitations

`NTable` is not a full data grid. Advanced filtering, column resizing, virtual scroll, and server orchestration belong in the consuming app or a future table-focused iteration.
