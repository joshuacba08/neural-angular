# NKnob

`NKnob` displays and adjusts a bounded numeric value using a circular control. Use it for creative controls, compact metrics, or tuning values where a radial affordance is useful.

## Status

| Item             | Status                                   |
| ---------------- | ---------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`        |
| Public import    | Root package entry only                  |
| Component status | Shipped                                  |
| Source           | `packages/ui/src/knob/knob.component.ts` |

## Import

```ts
import { NKnob } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input      | Type                  | Default     | Description                                                                |
| ---------- | --------------------- | ----------- | -------------------------------------------------------------------------- |
| `label`    | `string \| undefined` | `undefined` | Optional label.                                                            |
| `min`      | `number`              | `0`         | Minimum value.                                                             |
| `max`      | `number`              | `100`       | Maximum value.                                                             |
| `value`    | `number` model        | `60`        | Current value.                                                             |
| `step`     | `number`              | `1`         | Distance between values.                                                   |
| `disabled` | `boolean`             | `false`     | Disables the control.                                                      |
| `readonly` | `boolean`             | `false`     | Keeps the value: the control takes the focus, but people cannot change it. |

| Output   | Payload  | Description                     |
| -------- | -------- | ------------------------------- |
| `change` | `number` | Emitted when the value changes. |

## Example

```html
<n-knob
  label="Temperature"
  [min]="0"
  [max]="1"
  [step]="0.05"
  [(value)]="temperature"
  (change)="previewTemperature($event)"
/>
```

## Reactive Forms

Import `ReactiveFormsModule` and bind a numeric control with `[formControl]` or `formControlName`.

```ts
readonly gain = new FormControl<number | null>(30);
```

```html
<n-knob label="Gain" [min]="10" [max]="80" [formControl]="gain" />
```

Dragging or using the arrow keys changes the value. Page Up and Page Down move ten steps, and Home and End select the bounds. A reset to `null` displays `min`. A programmatic value outside the bounds displays at the nearest bound while preserving the original form value. Programmatic writes leave `valueChange` and `change` for user interaction. Standalone consumers can continue using `[(value)]` and `(change)`.

## Notes

- Prefer `NSlider` for precise linear adjustment.
- Always include a visible label for the value being changed.
- Keep range boundaries obvious in surrounding UI.
