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

| Input           | Type                  | Default    | Description                                                                |
| --------------- | --------------------- | ---------- | -------------------------------------------------------------------------- |
| `label`         | `string`              | `''`       | Visible label and grid name prefix.                                        |
| `selectionMode` | `'single' \| 'range'` | `'single'` | Date selection behavior.                                                   |
| `value`         | `any` model           | `null`     | Current date or range value.                                               |
| `disabled`      | `boolean`             | `false`    | Disables the control.                                                      |
| `readonly`      | `boolean`             | `false`    | Keeps the value: the control takes the focus, but people cannot change it. |

| Output   | Payload | Description                                 |
| -------- | ------- | ------------------------------------------- |
| `select` | `any`   | Emitted when a date is selected.            |
| `apply`  | `any`   | Emitted when the current selection applies. |

## Example

```html
<n-datepicker
  label="Report dates"
  selectionMode="range"
  [(value)]="reportRange"
  (apply)="refreshReport($event)"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind the calendar with `[formControl]` or `formControlName`. Use a `Date | null` control for single selection or a `[Date | null, Date | null] | null` control for a range.

```ts
readonly reportRange = new FormControl<[Date | null, Date | null] | null>(null);
```

```html
<n-datepicker
  label="Report dates"
  selectionMode="range"
  [formControl]="reportRange"
/>
```

Selecting the first day of a range provides `[start, null]`. The second selection provides `[start, end]`. Programmatic dates open the corresponding month and a reset to `null` clears the selection. These form writes do not emit `valueChange`, `select`, or `apply`. The Apply action continues to emit the current calendar selection, including when the form uses `updateOn: 'blur'`.

## Keyboard and screen readers

The calendar grid has one tab stop. Use `label` to distinguish calendars on the same page. The month heading and selection summary announce changes, today is marked as the current date, and range dates distinguish the start, end, and days between them. [WAI-ARIA date picker keyboard pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/)

| Key                              | Behavior                                                           |
| -------------------------------- | ------------------------------------------------------------------ |
| Arrow keys                       | Move by day or week, including across month boundaries.            |
| Home or End                      | Move to Sunday or Saturday of the current week.                    |
| Page Up or Page Down             | Move to the previous or next month.                                |
| Shift+Page Up or Shift+Page Down | Move to the previous or next year.                                 |
| Enter or Space                   | Select the focused day in single mode, or select a range endpoint. |

Month and year jumps keep the day number when available and use the target month's last day otherwise. Navigation leaves the current selection intact. With `updateOn: 'blur'`, changes commit when focus leaves the calendar, including its header and footer buttons.

## Notes

- Normalize date values at application boundaries.
- Use range mode for filters that need both start and end dates.
