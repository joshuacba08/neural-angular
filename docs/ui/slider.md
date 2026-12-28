# NSlider

`NSlider` adjusts a bounded numeric value along a horizontal range. Use it for filters, thresholds, creative controls, and settings where relative position matters.

## Status

| Item             | Status                                       |
| ---------------- | -------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`            |
| Public import    | Root package entry only                      |
| Component status | Shipped                                      |
| Source           | `packages/ui/src/slider/slider.component.ts` |

## Import

```ts
import { NSlider } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input       | Type                                     | Default     | Description               |
| ----------- | ---------------------------------------- | ----------- | ------------------------- |
| `label`     | `string \| undefined`                    | `undefined` | Optional label.           |
| `value`     | `number`                                 | `0`         | Current value.            |
| `min`       | `number`                                 | `0`         | Minimum value.            |
| `max`       | `number`                                 | `100`       | Maximum value.            |
| `step`      | `number`                                 | `1`         | Step interval.            |
| `showValue` | `boolean`                                | `true`      | Shows current value text. |
| `disabled`  | `boolean`                                | `false`     | Disables interaction.     |
| `readonly`  | `boolean`                                | `false`     | Keeps the value: the field takes the focus, but people cannot change it. |
| `color`     | `'primary' \| 'secondary' \| 'tertiary'` | `'primary'` | Track accent color.       |
| `ariaLabel` | `string \| undefined` | `undefined` | Accessible name without a visible label. |

| Output        | Payload  | Description                     |
| ------------- | -------- | ------------------------------- |
| `valueChange` | `number` | Emitted when the value changes. |

## Example

```html
<n-slider
  label="Creativity"
  [min]="0"
  [max]="1"
  [step]="0.05"
  [value]="temperature"
  (valueChange)="temperature = $event"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind a numeric control with `[formControl]` or `formControlName`.

```ts
readonly temperature = new FormControl<number | null>(0.5);
```

```html
<n-slider label="Creativity" [min]="0" [max]="1" [step]="0.05" [formControl]="temperature" />
```

A reset to `null` displays `min`. A programmatic value outside the range or between steps displays the closest available position without writing it back to the form or emitting `valueChange`. User edits update the form with the selected number. Standalone consumers can continue using `[value]` and `(valueChange)`.

## Notes

- Use `NInputNumber` when exact typed values are more important.
- Keep ranges and units visible near the control.
- Avoid sliders for values with hidden or surprising consequences.
