# NSelect

`NSelect` is a CDK overlay-backed select control with combobox/listbox semantics, keyboard navigation, disabled options, placeholder support, and value-change output.

## Status

| Item             | Status                                       |
| ---------------- | -------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`            |
| Public import    | Root package entry only                      |
| Component status | Shipped                                      |
| Storybook docs   | `packages/ui/src/select/select.docs.mdx`     |
| Source           | `packages/ui/src/select/select.component.ts` |

## Import

```ts
import { NSelect, type NSelectOption } from '@neuralangular/angular-ui';
```

## API

```ts
interface NSelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}
```

| Input         | Type                       | Default     | Description                                                        |
| ------------- | -------------------------- | ----------- | ------------------------------------------------------------------ |
| `label`       | `string \| undefined`      | `undefined` | Field label.                                                       |
| `hint`        | `string \| undefined`      | `undefined` | Helper message shown when there is no error.                       |
| `error`       | `string \| undefined`      | `undefined` | Error message and invalid state.                                   |
| `placeholder` | `string \| undefined`      | `undefined` | Placeholder trigger text and optional placeholder option.          |
| `value`       | `string`                   | `''`        | Selected option value.                                             |
| `options`     | `readonly NSelectOption[]` | `[]`        | Selectable options.                                                |
| `size`        | `'sm' \| 'md' \| 'lg'`     | `'md'`      | Trigger height and text size.                                      |
| `disabled`    | `boolean`                  | `false`     | Disables the trigger.                                              |
| `readonly`    | `boolean`                  | `false`     | Keeps the value: the field takes the focus, but people cannot change it. |
| `required`    | `boolean`                  | `false`     | Marks the control as required and disables the placeholder option. |
| `ariaLabel` | `string \| undefined` | `undefined` | Accessible name without a visible label. |

| Output        | Type     | Description                      |
| ------------- | -------- | -------------------------------- |
| `valueChange` | `string` | Emits the selected option value. |

## Examples

```html
<n-select
  label="Model"
  placeholder="Select model"
  [options]="modelOptions"
  [value]="model"
  (valueChange)="model = $event"
/>
```

```ts
modelOptions: NSelectOption[] = [
  { label: 'Neural Pro', value: 'pro' },
  { label: 'Neural Lite', value: 'lite' },
  { label: 'Experimental', value: 'exp', disabled: true },
];
```

## Keyboard Behavior

| Key               | Behavior                                                 |
| ----------------- | -------------------------------------------------------- |
| `ArrowDown`       | Opens the panel or moves to the next enabled option.     |
| `ArrowUp`         | Opens the panel or moves to the previous enabled option. |
| `Home` / `End`    | Opens the panel at the first or last enabled option, or moves there when already open. |
| Printable characters | Moves to a matching enabled option, opening the panel when needed. |
| `Enter` / `Space` | Opens the panel or selects the active option.            |
| `Escape`          | Closes the panel and keeps the current selection.        |
| `Tab`             | Closes the panel and lets focus continue without selecting the active option. |

## Accessibility Notes

- Use `label` to name both the combobox and its popup for screen readers.
- Focus stays on the trigger while it exposes the active option through `aria-activedescendant`. The panel scrolls to keep that option visible.
- Each option exposes its selection and disabled state. Moving the active option leaves the current value intact. [WAI-ARIA select-only combobox example](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/)
- Hint and error messages are connected with `aria-describedby`.
- `error` sets `aria-invalid="true"`.

## Reactive Forms

Import `ReactiveFormsModule` and `NSelect` in the consuming component. Use `[formControl]` or `formControlName` to bind a string control.

```ts
readonly model = new FormControl('pro');
```

```html
<n-select label="Model" placeholder="Select model" [options]="modelOptions" [formControl]="model" />
```

The form value matches an option by its string `value`. A reset to `null` clears the selection and shows the placeholder if provided. Blur marks the control as touched. Disable the control through the form to close the panel and prevent further interaction. Standalone use still supports `[value]` and `(valueChange)`, and `valueChange` reports user selections.

## Related Components

- `NAutoComplete` for text input with suggestions.
- `NMultiSelect` for multiple values.
- `NListbox` for persistent option lists.
