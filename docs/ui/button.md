# NButton

`NButton` is the primary action primitive in `@neuralangular/angular-ui`. It renders a real internal `<button>`, supports projected content, and uses the public `--n-*` token layer for sizing, color, focus, loading, and motion states.

## Status

| Item             | Status                                       |
| ---------------- | -------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`            |
| Public import    | Root package entry only                      |
| Component status | Shipped                                      |
| Storybook docs   | `packages/ui/src/button/button.docs.mdx`     |
| Source           | `packages/ui/src/button/button.component.ts` |

## Import

```ts
import { NButton } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input       | Type                              | Default     | Description                                                                                   |
| ----------- | --------------------------------- | ----------- | --------------------------------------------------------------------------------------------- |
| `variant`   | `NButtonVariant`                  | `'primary'` | Visual treatment and action tone.                                                             |
| `size`      | `'sm' \| 'md' \| 'lg' \| 'xl'`    | `'md'`      | Button height and horizontal padding.                                                         |
| `type`      | `'button' \| 'submit' \| 'reset'` | `'button'`  | Native button type.                                                                           |
| `disabled`  | `boolean`                         | `false`     | Disables the internal button.                                                                 |
| `loading`   | `boolean`                         | `false`     | Shows a spinner, hides projected content visually, sets `aria-busy`, and disables the button. |
| `fullWidth` | `boolean`                         | `false`     | Makes the button fill its parent width.                                                       |
| `iconOnly`  | `boolean`                         | `false`     | Makes the button circular and sized equally on both axes.                                     |
| `ariaLabel` | `string \| null`                  | `null`      | Accessible name used when `iconOnly` is true.                                                 |

```ts
type NButtonVariant =
  | 'primary'
  | 'gemini'
  | 'accent'
  | 'danger'
  | 'outline'
  | 'outline-gemini'
  | 'tonal'
  | 'tonal-violet'
  | 'ghost'
  | 'secondary';
```

## Examples

```html
<n-button>Save changes</n-button>
<n-button variant="secondary">Cancel</n-button>
<n-button variant="danger" [loading]="isDeleting">Delete</n-button>
<n-button type="submit" [fullWidth]="true">Submit form</n-button>
```

```html
<n-button variant="gemini">
  <n-icon name="sparkles" size="sm" />
  Generate
</n-button>
```

```html
<n-button [iconOnly]="true" ariaLabel="Add item">
  <n-icon name="plus" size="sm" />
</n-button>
```

## Variant Guidance

| Variant          | Use                                                        |
| ---------------- | ---------------------------------------------------------- |
| `primary`        | Main action on a screen or surface.                        |
| `gemini`         | Highest-emphasis generated, AI, or hero action.            |
| `accent`         | Secondary high-emphasis action with violet/pink treatment. |
| `danger`         | Destructive action.                                        |
| `outline`        | Visible but less dominant primary action.                  |
| `outline-gemini` | High-emphasis outline action.                              |
| `tonal`          | Low-emphasis primary action.                               |
| `tonal-violet`   | Low-emphasis violet action.                                |
| `ghost`          | Lightweight primary action in dense UI.                    |
| `secondary`      | Muted action beside a stronger primary action.             |

## Accessibility Notes

- `NButton` uses a native internal `<button>`.
- `loading` disables the button and sets `aria-busy="true"`.
- Provide `ariaLabel` whenever `iconOnly` is true.
- The focus ring is driven by `:focus-visible`.
- Motion is reduced when `prefers-reduced-motion: reduce` is active.

## Related Components

- `NIcon` for icon composition.
- `NSplitButton` for split primary/secondary actions.
- `NToggleButton` for binary action state.
- `NSpeedDial` for floating compact action menus.
