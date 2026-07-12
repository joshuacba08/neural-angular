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
| `required`    | `boolean`                  | `false`     | Marks the control as required and disables the placeholder option. |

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
| `Enter` / `Space` | Opens the panel or selects the active option.            |
| `Escape`          | Closes the panel.                                        |
| `Tab`             | Closes the panel and lets focus continue.                |

## Accessibility Notes

- The trigger uses `role="combobox"` and references the listbox panel.
- Options use `role="option"` and expose selection state.
- Hint and error messages are connected with `aria-describedby`.
- `error` sets `aria-invalid="true"`.
- The component emits `valueChange`; it is not a ControlValueAccessor in `0.1.2`.

## Related Components

- `NAutoComplete` for text input with suggestions.
- `NMultiSelect` for multiple values.
- `NListbox` for persistent option lists.
