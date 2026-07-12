# NBadge

`NBadge` is a compact status label for counts, states, semantic labels, versions, and short metadata.

## Status

| Item             | Status                                     |
| ---------------- | ------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`          |
| Public import    | Root package entry only                    |
| Component status | Shipped                                    |
| Storybook docs   | `packages/ui/src/badge/badge.docs.mdx`     |
| Source           | `packages/ui/src/badge/badge.component.ts` |

## Import

```ts
import { NBadge } from '@neuralangular/angular-ui';
```

## API

| Input     | Type                 | Default     | Description                            |
| --------- | -------------------- | ----------- | -------------------------------------- |
| `variant` | `NBadgeVariant`      | `'neutral'` | Semantic or gradient visual tone.      |
| `size`    | `'sm' \| 'md'`       | `'sm'`      | Badge height and text size.            |
| `shape`   | `'pill' \| 'square'` | `'pill'`    | Fully rounded or softly squared shape. |
| `dot`     | `boolean`            | `false`     | Adds a leading current-color dot.      |

```ts
type NBadgeVariant =
  | 'neutral'
  | 'gradient'
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';
```

## Examples

```html
<n-badge>Idle</n-badge>
<n-badge variant="gradient">Gemini</n-badge>
<n-badge variant="success" [dot]="true">Active</n-badge>
<n-badge variant="warning">Beta</n-badge>
<n-badge variant="danger">Failed</n-badge>
<n-badge variant="info" shape="square">v22.0.1</n-badge>
```

## Usage Notes

- Keep badge text short.
- Use `dot` for presence-like state, not as the only source of meaning.
- Prefer `shape="square"` for versions, counts, and compact technical metadata.
- `NBadge` is display-only; use a button or chip when the label is interactive.

## Related Components

- `NChip` for selectable or removable labels.
- `NStatusDot` for compact presence indicators.
- `NAlert` for larger semantic messages.
