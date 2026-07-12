# NSpinner

`NSpinner` renders compact loading indicators in ring or dots mode.

## Status

| Item             | Status                                         |
| ---------------- | ---------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`              |
| Public import    | Root package entry only                        |
| Component status | Shipped                                        |
| Storybook docs   | `packages/ui/src/spinner/spinner.docs.mdx`     |
| Source           | `packages/ui/src/spinner/spinner.component.ts` |

## Import

```ts
import { NSpinner } from '@neuralangular/angular-ui';
```

## API

| Input     | Type                                              | Default     | Description               |
| --------- | ------------------------------------------------- | ----------- | ------------------------- |
| `size`    | `'sm' \| 'md' \| 'lg'`                            | `'md'`      | Spinner dimensions.       |
| `variant` | `'primary' \| 'neutral' \| 'success' \| 'danger'` | `'primary'` | Color tone.               |
| `mode`    | `'ring' \| 'dots'`                                | `'ring'`    | Visual spinner style.     |
| `label`   | `string \| undefined`                             | `undefined` | Accessible loading label. |

## Examples

```html
<n-spinner />
<n-spinner size="sm" variant="neutral" />
<n-spinner mode="dots" variant="success" label="Saving" />
```

## Accessibility Notes

- When `label` is provided, the spinner uses `role="status"` and exposes the label.
- Without a label, the spinner is marked `aria-hidden="true"`.
- Motion is disabled when `prefers-reduced-motion: reduce` is active.

## Related Components

- `NProgress` for known progress.
- `NSkeleton` for placeholder loading.
- `NButton` for loading action states.
