# NPromptInput

`NPromptInput` is an AI prompt composer with textarea input, submit action, optional clear action, counter, loading state, and keyboard submit support.

## Status

| Item             | Status                                                   |
| ---------------- | -------------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                        |
| Public import    | Root package entry only                                  |
| Component status | Shipped                                                  |
| Source           | `packages/ui/src/prompt-input/prompt-input.component.ts` |

## Import

```ts
import { NPromptInput } from '@neuralangular/angular-ui';
```

## API

| Input         | Type                                   | Default           |
| ------------- | -------------------------------------- | ----------------- |
| `value`       | `string`                               | `''`              |
| `placeholder` | `string`                               | `'Ask Neural...'` |
| `label`       | `string \| undefined`                  | `undefined`       |
| `hint`        | `string \| undefined`                  | `undefined`       |
| `disabled`    | `boolean`                              | `false`           |
| `loading`     | `boolean`                              | `false`           |
| `size`        | `'md' \| 'lg'`                         | `'lg'`            |
| `variant`     | `'default' \| 'surface' \| 'gradient'` | `'surface'`       |
| `minRows`     | `number`                               | `3`               |
| `maxRows`     | `number`                               | `8`               |
| `submitLabel` | `string`                               | `'Send'`          |
| `submitIcon`  | `string`                               | `'arrow-right'`   |
| `clearable`   | `boolean`                              | `true`            |
| `showCounter` | `boolean`                              | `false`           |
| `maxLength`   | `number \| undefined`                  | `undefined`       |
| `submitOnEnter` | `boolean`                            | `false`           |
| `clearOnSubmit` | `boolean`                            | `false`           |
| `stoppable`   | `boolean`                              | `false`           |

| Output        | Type     |
| ------------- | -------- |
| `valueChange` | `string` |
| `submitted`   | `string` |
| `cleared`     | `void`   |
| `stopped`     | `void`   |

## Example

```html
<n-prompt-input
  placeholder="Ask Neural to enhance, analyze or generate..."
  [(value)]="prompt"
  [showCounter]="true"
  [maxLength]="240"
  (submitted)="submitPrompt($event)"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind a string control with `[formControl]` or `formControlName`.

```ts
readonly prompt = new FormControl('', { nonNullable: true });
```

```html
<n-prompt-input label="Prompt" [formControl]="prompt" [showCounter]="true" (submitted)="submitPrompt($event)" />
```

Submitting emits the text currently displayed, including when the form uses `updateOn: 'blur'`. Clear empties the composer and continues to emit `valueChange` and `cleared`. Programmatic writes update the text and counter without emitting those events or `submitted`. Standalone consumers can continue using `[value]` and `(valueChange)`.

## Limitations

`NPromptInput` does not call a backend, attach files, select models, or stream responses. It emits prompt events for the consuming app.
