# NInputOtp

`NInputOtp` captures short one-time codes with a fixed number of cells. It is intended for verification, login, device pairing, and invite-code flows.

## Status

| Item             | Status                                             |
| ---------------- | -------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                  |
| Public import    | Root package entry only                            |
| Component status | Shipped                                            |
| Source           | `packages/ui/src/input-otp/input-otp.component.ts` |

## Import

```ts
import { NInputOtp } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input         | Type      | Default           | Description                       |
| ------------- | --------- | ----------------- | --------------------------------- |
| `length`      | `number`  | `6`               | Number of code cells.             |
| `value`       | `string`  | `''`              | Current code value.               |
| `disabled`    | `boolean` | `false`           | Disables entry.                   |
| `readonly`    | `boolean` | `false`           | Keeps the value: the field takes the focus, but people cannot change it. |
| `placeholder` | `string`  | `'·'`             | Placeholder shown in empty cells. |
| `ariaLabel`   | `string`  | `'One-time code'` | Accessible label.                 |

| Output        | Payload  | Description                              |
| ------------- | -------- | ---------------------------------------- |
| `valueChange` | `string` | Emitted when the code changes.           |
| `completed`   | `string` | Emitted when all cells have been filled. |

## Example

```html
<n-input-otp
  [length]="6"
  [value]="code"
  (valueChange)="code = $event"
  (completed)="verifyCode($event)"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind a string control with `[formControl]` or `formControlName`. Keep codes as strings to retain leading zeros.

```ts
readonly code = new FormControl('', { nonNullable: true });
```

```html
<n-input-otp [length]="6" [formControl]="code" />
```

Programmatic writes populate the cells without emitting `valueChange` or `completed`. Resetting to `null` clears all cells, and so does an empty `[value]`. A code from autofill fills all the cells. Focus can move between cells without marking the control as touched. A user edit or paste still emits `valueChange`, and a complete code still emits `completed`. Both events are also available for standalone use with `[value]`.

## Accessibility Notes

- Provide nearby text explaining where the code was sent.
- Use `completed` for convenience, but still allow manual submit.
- Keep errors outside the component in a live validation region when needed.
