# NSelectButton

`NSelectButton` presents a segmented option group for single or multiple selection. Use it for compact mode switches, filters, and mutually exclusive settings.

## Status

| Item             | Status                                                     |
| ---------------- | ---------------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                          |
| Public import    | Root package entry only                                    |
| Component status | Shipped                                                    |
| Source           | `packages/ui/src/select-button/select-button.component.ts` |

## Import

```ts
import { NSelectButton } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input       | Type                  | Default     | Description                                                                |
| ----------- | --------------------- | ----------- | -------------------------------------------------------------------------- |
| `options`   | `any[]`               | `[]`        | Options rendered as buttons.                                               |
| `field`     | `string \| undefined` | `undefined` | Object property used as the display label.                                 |
| `multiple`  | `boolean`             | `false`     | Enables selecting multiple options.                                        |
| `value`     | `any` model           | `null`      | Selected option or options.                                                |
| `ariaLabel` | `string \| undefined` | `undefined` | Accessible name without a visible label.                                   |
| `disabled`  | `boolean`             | `false`     | Disables the control.                                                      |
| `readonly`  | `boolean`             | `false`     | Keeps the value: the control takes the focus, but people cannot change it. |

| Output   | Payload | Description                     |
| -------- | ------- | ------------------------------- |
| `select` | `any`   | Emitted when selection changes. |

## Example

```html
<n-select-button
  [options]="viewModes"
  field="label"
  [(value)]="viewMode"
  (select)="changeView($event)"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind the group with `[formControl]` or `formControlName`.

```ts
readonly filters = new FormControl<string[]>([], { nonNullable: true });
```

```html
<n-select-button
  [options]="filterOptions"
  [multiple]="true"
  [formControl]="filters"
/>
```

Single selection supplies the selected option or `null` when it is deselected. A `required` single selection cannot be deselected. Multiple selection supplies an array. Resetting a nullable control to `null` clears the displayed selection. With `updateOn: 'blur'`, focus can move between buttons before the form commits the change. Programmatic writes update selection without emitting `valueChange` or `select`. Standalone consumers can continue using `[(value)]` and `(select)`.

## Notes

- Use two to five options for best readability.
- Prefer `NTabs` for navigation between larger views.
- Use `multiple` for filter chips, not primary navigation.
