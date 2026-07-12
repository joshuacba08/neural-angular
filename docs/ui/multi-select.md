# NMultiSelect

`NMultiSelect` lets users collect multiple values from a suggestion list. It is useful for labels, assignees, filters, segments, and other additive selections.

## Status

| Item             | Status                                                   |
| ---------------- | -------------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                        |
| Public import    | Root package entry only                                  |
| Component status | Shipped                                                  |
| Source           | `packages/ui/src/multi-select/multi-select.component.ts` |

## Import

```ts
import { NMultiSelect } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input         | Type                  | Default     | Description                                |
| ------------- | --------------------- | ----------- | ------------------------------------------ |
| `placeholder` | `string`              | `'+ Add'`   | Placeholder/action text.                   |
| `options`     | `any[]`               | `[]`        | Available options.                         |
| `field`       | `string \| undefined` | `undefined` | Object property used as the display label. |
| `value`       | `any[]` model         | `[]`        | Selected values.                           |

| Output   | Payload | Description                 |
| -------- | ------- | --------------------------- |
| `select` | `any[]` | Emitted when values change. |

## Example

```html
<n-multi-select
  placeholder="+ Add label"
  [options]="labels"
  field="name"
  [(value)]="selectedLabels"
  (select)="saveLabels($event)"
/>
```

## Notes

- Keep the option label short enough for chips.
- Debounce remote option search outside the component.
- For very large datasets, provide filtered options rather than the full list.
