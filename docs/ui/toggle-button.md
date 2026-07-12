# NToggleButton

`NToggleButton` is a button-like binary control with optional on/off labels and icons. Use it when the toggle itself is an action surface.

## Status

| Item             | Status                                                     |
| ---------------- | ---------------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                          |
| Public import    | Root package entry only                                    |
| Component status | Shipped                                                    |
| Source           | `packages/ui/src/toggle-button/toggle-button.component.ts` |

## Import

```ts
import { NToggleButton } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input      | Type                  | Default     | Description                 |
| ---------- | --------------------- | ----------- | --------------------------- |
| `onLabel`  | `string`              | `''`        | Label shown when checked.   |
| `offLabel` | `string`              | `''`        | Label shown when unchecked. |
| `onIcon`   | `string \| undefined` | `undefined` | Icon shown when checked.    |
| `offIcon`  | `string \| undefined` | `undefined` | Icon shown when unchecked.  |
| `checked`  | `boolean` model       | `false`     | Current toggle state.       |

| Output   | Payload   | Description                     |
| -------- | --------- | ------------------------------- |
| `change` | `boolean` | Emitted when the state changes. |

## Example

```html
<n-toggle-button
  onLabel="Live"
  offLabel="Paused"
  onIcon="play"
  offIcon="pause"
  [(checked)]="isLive"
  (change)="setLiveMode($event)"
/>
```

## Notes

- Use `NSwitch` for settings-style toggles.
- Use clear labels when the icon alone is ambiguous.
- Keep on/off states visually and textually distinct.
