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
| `readonly` | `boolean` | `false` | Keeps the value: the field takes the focus, but people cannot change it. |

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

## Reactive Forms

Import `ReactiveFormsModule` and bind a boolean control with `[formControl]` or `formControlName`.

```ts
readonly notifications = new FormControl(false, { nonNullable: true });
```

```html
<n-switch [formControl]="notifications" />
```

A nullable control displays `null` as off. Blur marks the control as touched. A user toggle updates the form and emits `checkedChange`. Programmatic form writes update the switch without emitting that event. For standalone use, bind `[checked]` and handle `(checkedChange)`.

## Accessibility Notes

- Pair switches with visible labels.
- Use switches for settings that can apply immediately.
- Use checkboxes when selection is part of a larger form submission.
