# NTextarea

`NTextarea` is a standalone multi-line field with label, hint, error, resize, rows, size, and value-change support.

## Status

| Item             | Status                                           |
| ---------------- | ------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                |
| Public import    | Root package entry only                          |
| Component status | Shipped                                          |
| Storybook docs   | `packages/ui/src/textarea/textarea.docs.mdx`     |
| Source           | `packages/ui/src/textarea/textarea.component.ts` |

## Import

```ts
import { NTextarea } from '@neuralangular/angular-ui';
```

## API

| Input         | Type                                             | Default      | Description                                              |
| ------------- | ------------------------------------------------ | ------------ | -------------------------------------------------------- |
| `label`       | `string \| undefined`                            | `undefined`  | Field label.                                             |
| `hint`        | `string \| undefined`                            | `undefined`  | Helper message shown when there is no error.             |
| `error`       | `string \| undefined`                            | `undefined`  | Error message and invalid state.                         |
| `placeholder` | `string \| undefined`                            | `undefined`  | Native placeholder text.                                 |
| `value`       | `string`                                         | `''`         | Current value.                                           |
| `rows`        | `number`                                         | `4`          | Native textarea row count.                               |
| `size`        | `'sm' \| 'md' \| 'lg'`                           | `'md'`       | Padding and text size.                                   |
| `disabled`    | `boolean`                                        | `false`      | Native disabled state.                                   |
| `readonly`    | `boolean`                                        | `false`      | Native readonly state.                                   |
| `required`    | `boolean`                                        | `false`      | Native required state.                                   |
| `resize`      | `'none' \| 'vertical' \| 'horizontal' \| 'both'` | `'vertical'` | CSS resize behavior.                                     |
| `ariaLabel`   | `string \| undefined`                            | `undefined`  | Accessible name without a visible label.                 |
| `name`        | `string \| undefined`                            | `undefined`  | Native name.                                             |
| `maxlength`   | `number \| undefined`                            | `undefined`  | Most characters that the user can type. Shows a counter. |

| Output        | Type     | Description                                      |
| ------------- | -------- | ------------------------------------------------ |
| `valueChange` | `string` | Emits the native textarea value on input events. |

## Examples

```html
<n-textarea
  label="Prompt"
  placeholder="Describe what you want to generate..."
  [rows]="6"
  [value]="prompt"
  (valueChange)="prompt = $event"
/>
```

```html
<n-textarea
  label="Review notes"
  resize="none"
  size="sm"
  hint="Visible to the internal review team."
/>
```

## Accessibility Notes

- The label is connected to the native `<textarea>`.
- Hint and error messages are connected with `aria-describedby`.
- `error` sets `aria-invalid="true"`.

## Reactive Forms

Import `ReactiveFormsModule` and `NTextarea` in the consuming component. Use `[formControl]` or `formControlName` to bind a string control.

```ts
readonly notes = new FormControl('');
```

```html
<n-textarea label="Review notes" [formControl]="notes" />
```

A connected form control supplies the value and can disable or enable the field. Blur marks it as touched, and resetting to `null` clears the textarea. Standalone fields still support `[value]` and `(valueChange)`. Programmatic form updates leave `valueChange` for native input events.

## Related Components

- `NInput` for single-line fields.
- `NPromptInput` for AI prompt composition.
- `NInputGroup` for compact field grouping.
