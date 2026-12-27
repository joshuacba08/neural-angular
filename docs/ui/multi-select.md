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

| Input         | Type                  | Default     | Description                                                                |
| ------------- | --------------------- | ----------- | -------------------------------------------------------------------------- |
| `label`       | `string`              | `''`        | Visible name for the control and its list.                                 |
| `placeholder` | `string`              | `'+ Add'`   | Placeholder/action text.                                                   |
| `options`     | `any[]`               | `[]`        | Available options.                                                         |
| `field`       | `string \| undefined` | `undefined` | Object property used as the display label.                                 |
| `value`       | `any[]` model         | `[]`        | Selected values.                                                           |
| `maxSelected` | `number`              | `0`         | Most options to choose. `0` has no limit.                                  |
| `disabled`    | `boolean`             | `false`     | Disables the control.                                                      |
| `readonly`    | `boolean`             | `false`     | Keeps the value: the control takes the focus, but people cannot change it. |

| Output   | Payload | Description                 |
| -------- | ------- | --------------------------- |
| `select` | `any[]` | Emitted when values change. |

## Example

```html
<n-multi-select
  label="Labels"
  placeholder="+ Add label"
  [options]="labels"
  field="name"
  [(value)]="selectedLabels"
  (select)="saveLabels($event)"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind an array control with `[formControl]` or `formControlName`.

```ts
readonly selectedLabels = new FormControl<{ name: string }[]>([], { nonNullable: true });
```

```html
<n-multi-select
  label="Labels"
  [options]="labels"
  field="name"
  [formControl]="selectedLabels"
/>
```

The form value contains the selected items. A reset to `null` clears the displayed selection. Focus can move among the trigger, options, and chip removal buttons before the form marks the control as touched. Disabling the form control closes the dropdown and disables chip removal. Standalone `[(value)]` and the `select` event remain available. Programmatic form writes update the chips without emitting those events.

## Keyboard and screen readers

Supply a `label` when using multiple controls in the same form. The trigger exposes whether the list is open and how many values are selected. The list exposes each option's selection state. [WAI-ARIA listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)

| Key                                        | Behavior                                                                   |
| ------------------------------------------ | -------------------------------------------------------------------------- |
| Arrow Down, Enter, or Space on the trigger | Opens the list and focuses the first selected option, or the first option. |
| Arrow Up on the trigger                    | Opens the list at the last option.                                         |
| Arrow keys, Home, or End inside the list   | Moves focus while keeping the current selection.                           |
| Printable characters inside the list       | Moves to an option whose label starts with the typed characters.           |
| Space or Enter inside the list             | Toggles the focused option and keeps the list open.                        |
| Escape or Shift+Tab inside the list        | Closes the list and returns focus to the trigger.                          |
| Tab inside the list                        | Moves to the next control and closes the list.                             |

The selected chips have individually named removal buttons. After keyboard removal, focus returns to the trigger.

## Notes

- Keep the option label short enough for chips.
- Debounce remote option search outside the component.
- For very large datasets, provide filtered options rather than the full list.
