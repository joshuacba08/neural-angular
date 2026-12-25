# NChip

`NChip` provides compact filter chips and tag chips. Use it for selected facets, labels, removable metadata, and small inline state tokens.

## Status

| Item             | Status                                   |
| ---------------- | ---------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`        |
| Public import    | Root package entry only                  |
| Component status | Shipped                                  |
| Storybook docs   | `packages/ui/src/chip/chip.docs.mdx`     |
| Source           | `packages/ui/src/chip/chip.component.ts` |

## Import

```ts
import { NChip } from '@neuralangular/angular-ui';
```

## API

| Input       | Type                | Default     | Description                                    |
| ----------- | ------------------- | ----------- | ---------------------------------------------- |
| `mode`      | `'filter' \| 'tag'` | `'filter'`  | Selectable filter style or label/tag style.    |
| `variant`   | `NChipVariant`      | `'default'` | Visual tone.                                   |
| `size`      | `'sm' \| 'md'`      | `'md'`      | Chip height and text size.                     |
| `selected`  | `boolean`           | `false`     | Applies the selected state for filter chips.   |
| `disabled`  | `boolean`           | `false`     | Applies disabled styling and prevents removal. |
| `removable` | `boolean`           | `false`     | Shows a remove button.                         |

| Output    | Type   | Description                                         |
| --------- | ------ | --------------------------------------------------- |
| `removed` | `void` | Emitted when the internal remove button is clicked. |

```ts
type NChipVariant =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'danger';
```

## Examples

```html
<n-chip [selected]="true">All models</n-chip>
<n-chip>Neural Pro</n-chip>
<n-chip size="sm">Compact</n-chip>
```

```html
<n-chip mode="tag" variant="primary">Blue</n-chip>
<n-chip mode="tag" variant="success">Success</n-chip>
<n-chip mode="tag" variant="warning" [removable]="true" (removed)="removeTag()">
  Beta
</n-chip>
```

```html
<n-chip mode="tag" class="n-chip-with-avatar">
  <n-avatar name="John Doe" size="xs" variant="blue-violet" />
  John Doe
</n-chip>
```

## Accessibility Notes

- `NChip` is a visual primitive, not a native checkbox or button.
- If a filter chip changes app state, wire the surrounding control semantics in the consuming app.
- The remove affordance is a real internal `<button>` named after the chip, such as "Remove chip Beta".
- A filter chip is a button with `aria-pressed`. Bind it with `[(selected)]`.

## Related Components

- `NBadge` for display-only status labels.
- `NAvatar` for identity chips.
- `NButton` for full action controls.
