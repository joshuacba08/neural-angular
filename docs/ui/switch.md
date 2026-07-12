# NSwitch

`NSwitch` toggles a binary setting. Use it for immediate on/off preferences, feature flags, and simple boolean controls.

## Status

| Item             | Status                                       |
| ---------------- | -------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`            |
| Public import    | Root package entry only                      |
| Component status | Shipped                                      |
| Source           | `packages/ui/src/switch/switch.component.ts` |

## Import

```ts
import { NSwitch } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input      | Type      | Default | Description           |
| ---------- | --------- | ------- | --------------------- |
| `checked`  | `boolean` | `false` | Current on/off state. |
| `disabled` | `boolean` | `false` | Disables interaction. |

| Output          | Payload   | Description                     |
| --------------- | --------- | ------------------------------- |
| `checkedChange` | `boolean` | Emitted when the state changes. |

## Example

```html
<label>
  Enable notifications
  <n-switch
    [checked]="notifications"
    (checkedChange)="notifications = $event"
  />
</label>
```

## Accessibility Notes

- Pair switches with visible labels.
- Use switches for settings that can apply immediately.
- Use checkboxes when selection is part of a larger form submission.
