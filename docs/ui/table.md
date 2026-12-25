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
| `loading`            | `boolean`                              | `false`                              |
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

## Reactive Forms

Import `ReactiveFormsModule` and use `[formControl]` or `formControlName` to bind row selection. In `single` mode the value is the selected row or `null`. In `multiple` mode selection changes yield an array of rows. The header checkbox selects the rows that match the search, including those on other pages.

```ts
readonly selectedRows = new FormControl<AssetRow[]>([], { nonNullable: true });
```

```html
<n-table
  [columns]="columns"
  [data]="rows"
  selectionMode="multiple"
  [formControl]="selectedRows"
/>
```

Programmatic selection matches rows by `dataKey`, and a reset to `null` clears the checked rows. The form's disabled state applies to row selection, while sorting and pagination remain available. Standalone usage continues to support `[(selection)]`.

## Limitations

`NTable` is not a full data grid. Advanced filtering, column resizing, and server orchestration belong in the consuming app or a future table-focused iteration.
