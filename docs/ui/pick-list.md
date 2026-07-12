# NPickList

`NPickList` moves items between source and target lists with selection buttons and drag-and-drop. Use it for assignment, queue building, permissions, and ordered selections.

## Status

| Item             | Status                                             |
| ---------------- | -------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                  |
| Public import    | Root package entry only                            |
| Component status | Shipped                                            |
| Source           | `packages/ui/src/pick-list/pick-list.component.ts` |

## Import

```ts
import { NPickList, type NPickListItem } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input          | Type              | Default       | Description            |
| -------------- | ----------------- | ------------- | ---------------------- |
| `source`       | `NPickListItem[]` | `[]`          | Available items.       |
| `target`       | `NPickListItem[]` | `[]`          | Selected target items. |
| `sourceHeader` | `string`          | `'Available'` | Source panel heading.  |
| `targetHeader` | `string`          | `'Queue'`     | Target panel heading.  |

| Output         | Payload           | Description                  |
| -------------- | ----------------- | ---------------------------- |
| `sourceChange` | `NPickListItem[]` | Emitted when source changes. |
| `targetChange` | `NPickListItem[]` | Emitted when target changes. |

```ts
interface NPickListItem<T = any> {
  label: string;
  icon?: string;
  iconStyle?: string;
  data?: T;
  selected?: boolean;
}
```

## Example

```html
<n-pick-list
  [source]="availableSteps"
  [target]="pipelineSteps"
  sourceHeader="Available"
  targetHeader="Pipeline"
  (sourceChange)="availableSteps = $event"
  (targetChange)="pipelineSteps = $event"
/>
```

## Notes

- The component depends on Angular CDK drag-and-drop.
- Keep item labels short and unique.
- Persist `target` order when order matters to the workflow.
