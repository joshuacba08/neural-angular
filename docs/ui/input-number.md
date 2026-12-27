# NInputNumber

`NInputNumber` provides a tokenized numeric field with increment and decrement controls. Use it for quantities, thresholds, limits, and compact numeric settings.

## Status

| Item             | Status                                                   |
| ---------------- | -------------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                        |
| Public import    | Root package entry only                                  |
| Component status | Shipped                                                  |
| Source           | `packages/ui/src/input-number/input-number.component.ts` |

## Import

```ts
import { NInputNumber } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input       | Type                   | Default     | Description               |
| ----------- | ---------------------- | ----------- | ------------------------- |
| `label`     | `string \| undefined`  | `undefined` | Optional field label.     |
| `hint`      | `string \| undefined`  | `undefined` | Helper text.              |
| `error`     | `string \| undefined`  | `undefined` | Error message.            |
| `value`     | `number`               | `0`         | Current numeric value.    |
| `min`       | `number \| null`       | `null`      | Minimum allowed value.    |
| `max`       | `number \| null`       | `null`      | Maximum allowed value.    |
| `stepValue` | `number`               | `1`         | Increment/decrement step. |
| `size`      | `'sm' \| 'md' \| 'lg'` | `'md'`      | Control size.             |
| `disabled`  | `boolean`              | `false`     | Disables the control.     |
| `readonly`  | `boolean`              | `false`     | Keeps the value: the field takes the focus, but people cannot change it. |
| `ariaLabel` | `string \| undefined` | `undefined` | Accessible name without a visible label. |

| Output        | Payload  | Description                     |
| ------------- | -------- | ------------------------------- |
| `valueChange` | `number` | Emitted when the value changes. |

## Example

```html
<n-input-number
  label="Replicas"
  [value]="replicas"
  [min]="1"
  [max]="12"
  [stepValue]="1"
  (valueChange)="replicas = $event"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind a numeric control with `[formControl]` or `formControlName`.

```ts
readonly replicas = new FormControl<number | null>(2);
```

```html
<n-input-number label="Replicas" [formControl]="replicas" [min]="1" [max]="12" />
```

With a connected form, clearing the field writes `null` and setting or resetting the control to `null` clears the display. `valueChange` continues to emit numbers for numeric edits and steps. Programmatic writes leave `valueChange` for user interaction. The field is touched when focus leaves the input and its step buttons.

## Typing and keyboard

While the user types, a number that can still grow into the range stays as it is. The limits apply when the user leaves the field or presses Enter. The up and down arrows change the value by one step, and Page Up and Page Down by ten. The field shows and accepts the decimal separator of the app's `LOCALE_ID`.

## Notes

- Enforce final business validation in the form or service layer.
- Use `hint` for range context when min and max are meaningful.
- Keep labels short in dense settings panels.
