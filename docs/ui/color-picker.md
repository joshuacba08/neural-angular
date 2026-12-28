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

| Input      | Type           | Default    | Description                                                                |
| ---------- | -------------- | ---------- | -------------------------------------------------------------------------- |
| `value`    | `string` model | `'4285F4'` | Current hex color without `#`.                                             |
| `disabled` | `boolean`      | `false`    | Disables the control.                                                      |
| `readonly` | `boolean`      | `false`    | Keeps the value: the control takes the focus, but people cannot change it. |

| Output   | Payload  | Description                     |
| -------- | -------- | ------------------------------- |
| `change` | `string` | Emitted when the color changes. |

## Example

```html
<n-color-picker [(value)]="accentColor" (change)="previewAccent($event)" />
```

## Reactive Forms

Import `ReactiveFormsModule` and bind a string control with `[formControl]` or `formControlName`.

```ts
readonly accentColor = new FormControl<string | null>('4285F4');
```

```html
<n-color-picker [formControl]="accentColor" />
```

Editing the hex field or selecting a swatch writes the hex string without `#`. A reset to `null` clears the field and selection. Focus can move between swatches and the hex field before the form marks the picker as touched. Programmatic writes update the display without emitting `valueChange` or `change`. Standalone consumers can continue using `[(value)]` and `(change)`.

## Notes

- Store colors in a normalized format in application state.
- Pair the picker with visible labels when used in forms.
- Validate server-provided colors before binding them into UI themes.
