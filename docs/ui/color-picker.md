# NColorPicker

`NColorPicker` provides a compact color input for token editors, dashboards, profile settings, and creative controls.

## Status

| Item             | Status                                                   |
| ---------------- | -------------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                        |
| Public import    | Root package entry only                                  |
| Component status | Shipped                                                  |
| Source           | `packages/ui/src/color-picker/color-picker.component.ts` |

## Import

```ts
import { NColorPicker } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input   | Type           | Default    | Description                    |
| ------- | -------------- | ---------- | ------------------------------ |
| `value` | `string` model | `'4285F4'` | Current hex color without `#`. |

| Output   | Payload  | Description                     |
| -------- | -------- | ------------------------------- |
| `change` | `string` | Emitted when the color changes. |

## Example

```html
<n-color-picker [(value)]="accentColor" (change)="previewAccent($event)" />
```

## Notes

- Store colors in a normalized format in application state.
- Pair the picker with visible labels when used in forms.
- Validate server-provided colors before binding them into UI themes.
