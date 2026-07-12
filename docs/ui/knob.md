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

| Input   | Type                  | Default     | Description     |
| ------- | --------------------- | ----------- | --------------- |
| `label` | `string \| undefined` | `undefined` | Optional label. |
| `min`   | `number`              | `0`         | Minimum value.  |
| `max`   | `number`              | `100`       | Maximum value.  |
| `value` | `number` model        | `60`        | Current value.  |

| Output   | Payload  | Description                     |
| -------- | -------- | ------------------------------- |
| `change` | `number` | Emitted when the value changes. |

## Example

```html
<n-knob
  label="Temperature"
  [min]="0"
  [max]="1"
  [(value)]="temperature"
  (change)="previewTemperature($event)"
/>
```

## Notes

- Prefer `NSlider` for precise linear adjustment.
- Always include a visible label for the value being changed.
- Keep range boundaries obvious in surrounding UI.
