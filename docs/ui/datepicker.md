# NDatePicker

`NDatePicker` provides single-date and range selection for scheduling, filtering, analytics, and booking flows.

## Status

| Item             | Status                                               |
| ---------------- | ---------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                    |
| Public import    | Root package entry only                              |
| Component status | Shipped                                              |
| Source           | `packages/ui/src/datepicker/datepicker.component.ts` |

## Import

```ts
import { NDatePicker } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input           | Type                  | Default    | Description                  |
| --------------- | --------------------- | ---------- | ---------------------------- |
| `selectionMode` | `'single' \| 'range'` | `'single'` | Date selection behavior.     |
| `value`         | `any` model           | `null`     | Current date or range value. |

| Output   | Payload | Description                                 |
| -------- | ------- | ------------------------------------------- |
| `select` | `any`   | Emitted when a date is selected.            |
| `apply`  | `any`   | Emitted when the current selection applies. |

## Example

```html
<n-datepicker
  selectionMode="range"
  [(value)]="reportRange"
  (apply)="refreshReport($event)"
/>
```

## Notes

- Normalize date values at application boundaries.
- Use range mode for filters that need both start and end dates.
- Add surrounding labels or form text for accessibility context.
