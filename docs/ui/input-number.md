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

## Notes

- Enforce final business validation in the form or service layer.
- Use `hint` for range context when min and max are meaningful.
- Keep labels short in dense settings panels.
