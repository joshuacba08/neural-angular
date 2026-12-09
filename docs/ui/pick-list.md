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

## Reactive Forms

Import `ReactiveFormsModule` and bind a control with the exported `NPickListValue<T>` type using `[formControl]` or `formControlName`. The value is an object containing both ordered arrays, `source` and `target`.

```ts
readonly steps = new FormControl<NPickListValue | null>({
  source: [{ label: 'Enhance' }, { label: 'Export' }],
  target: [],
});
```

```html
<n-pick-list [formControl]="steps" targetHeader="Pipeline" />
```

Transfers and reordering update both arrays together. Highlighting an item for transfer leaves the form value intact until the item is moved. Programmatic writes update both lists without emitting `sourceChange` or `targetChange`. A reset to `null` clears both panels. Standalone consumers can continue using `[source]`, `[target]`, and their corresponding change events.

## Notes

- The component depends on Angular CDK drag-and-drop.
- Keep item labels short and unique.
- Persist `target` order when order matters to the workflow.
