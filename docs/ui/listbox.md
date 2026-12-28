# NListbox

`NListbox` renders selectable options in a compact list. Use it when users need to choose one or more items from a visible set without opening a menu.

## Status

| Item             | Status                                         |
| ---------------- | ---------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`              |
| Public import    | Root package entry only                        |
| Component status | Shipped                                        |
| Source           | `packages/ui/src/listbox/listbox.component.ts` |

## Import

```ts
import { NListbox } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input       | Type                  | Default     | Description                                                                |
| ----------- | --------------------- | ----------- | -------------------------------------------------------------------------- |
| `label`     | `string`              | `''`        | Visible label and accessible name.                                         |
| `options`   | `any[]`               | `[]`        | Options rendered in the list.                                              |
| `field`     | `string \| undefined` | `undefined` | Object property used as the display label.                                 |
| `multiple`  | `boolean`             | `false`     | Enables multi-selection behavior.                                          |
| `value`     | `any` model           | `null`      | Selected value or values.                                                  |
| `ariaLabel` | `string`              | `'Options'` | Accessible name without a visible label.                                   |
| `disabled`  | `boolean`             | `false`     | Disables the control.                                                      |
| `readonly`  | `boolean`             | `false`     | Keeps the value: the control takes the focus, but people cannot change it. |

| Output   | Payload | Description                     |
| -------- | ------- | ------------------------------- |
| `select` | `any`   | Emitted when selection changes. |

## Example

```html
<n-listbox
  label="Environment"
  [options]="environments"
  field="name"
  [(value)]="selectedEnvironment"
  (select)="previewEnvironment($event)"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind the list with `[formControl]` or `formControlName`.

```ts
readonly environments = new FormControl<string[]>([], { nonNullable: true });
```

```html
<n-listbox
  label="Environments"
  [options]="environmentOptions"
  [multiple]="true"
  [formControl]="environments"
/>
```

Single selection supplies the selected item or `null` when deselected. Multiple selection supplies an array. Resetting a nullable control to `null` clears the displayed selection in either mode. Focus can move between options before the form marks the list as touched. Programmatic writes update the selection without emitting `valueChange` or `select`. Standalone consumers can continue using `[(value)]` and `select`.

## Keyboard and screen readers

Give each list a `label` that describes its choices. The list exposes its selection mode, the active option, and the selected state of each option. [WAI-ARIA listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)

| Key                    | Behavior                                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Tab or Shift+Tab       | Enters or leaves the list as a single tab stop. On entry, the first selected option or the first available option is active. |
| Arrow Up or Arrow Down | Moves the active option by one row.                                                                                          |
| Home or End            | Moves to the first or last option.                                                                                           |
| Printable characters   | Moves to an option whose label starts with the typed characters.                                                             |
| Enter or Space         | Toggles the active option. In single mode, choosing a different option replaces the selection.                               |

Moving the active option preserves the selection in both modes. With `updateOn: 'blur'`, changes commit when focus leaves the list.

## Notes

- The list scrolls after 320px. Set `--n-listbox-max-height` to change it.
- When a single selection is `required`, the user can change it but not remove it.

- Use `NSelect` when screen space is limited.
- Use `multiple` only when selected state remains easy to scan.
- Provide stable object references when binding complex values.
