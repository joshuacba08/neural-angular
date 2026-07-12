# NInput

`NInput` is a standalone text-field primitive with label, hint, error, size, variant, and value-change support.

## Status

| Item             | Status                                     |
| ---------------- | ------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`          |
| Public import    | Root package entry only                    |
| Component status | Shipped                                    |
| Storybook docs   | `packages/ui/src/input/input.docs.mdx`     |
| Source           | `packages/ui/src/input/input.component.ts` |

## Import

```ts
import { NInput } from '@neuralangular/angular-ui';
```

## API

| Input         | Type                               | Default     | Description                                  |
| ------------- | ---------------------------------- | ----------- | -------------------------------------------- |
| `label`       | `string \| undefined`              | `undefined` | Field label.                                 |
| `hint`        | `string \| undefined`              | `undefined` | Helper message shown when there is no error. |
| `error`       | `string \| undefined`              | `undefined` | Error message and invalid state.             |
| `placeholder` | `string \| undefined`              | `undefined` | Native placeholder text.                     |
| `type`        | `string`                           | `'text'`    | Native input type.                           |
| `value`       | `string`                           | `''`        | Current value.                               |
| `size`        | `'sm' \| 'md' \| 'lg'`             | `'md'`      | Field height and text size.                  |
| `variant`     | `'default' \| 'filled' \| 'ghost'` | `'default'` | Surface treatment.                           |
| `disabled`    | `boolean`                          | `false`     | Native disabled state.                       |
| `readonly`    | `boolean`                          | `false`     | Native readonly state.                       |
| `required`    | `boolean`                          | `false`     | Native required state.                       |

| Output        | Type     | Description                                   |
| ------------- | -------- | --------------------------------------------- |
| `valueChange` | `string` | Emits the native input value on input events. |

## Examples

```html
<n-input
  label="Email"
  type="email"
  placeholder="you@example.com"
  hint="Use your work email."
  [value]="email"
  (valueChange)="email = $event"
/>
```

```html
<n-input
  label="Workspace"
  variant="filled"
  size="lg"
  [required]="true"
  [error]="workspaceError"
/>
```

## Accessibility Notes

- `NInput` creates a stable internal `id` and associates the label with the native input.
- Hint and error messages are connected with `aria-describedby`.
- `error` sets `aria-invalid="true"`.
- The component emits `valueChange`; it is not a ControlValueAccessor in `0.1.2`.

## Related Components

- `NTextarea` for multi-line input.
- `NPassword` for password fields.
- `NInputNumber` for numeric values.
- `NIconField` and `NInputGroup` for field composition.
