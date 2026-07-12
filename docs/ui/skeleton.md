# NSkeleton

`NSkeleton` shows loading placeholders while content is being fetched or rendered. It supports rectangular, circular, and text-like shapes.

## Status

| Item             | Status                                           |
| ---------------- | ------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                |
| Public import    | Root package entry only                          |
| Component status | Shipped                                          |
| Source           | `packages/ui/src/skeleton/skeleton.component.ts` |

## Import

```ts
import { NSkeleton } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input    | Type                           | Default     | Description                      |
| -------- | ------------------------------ | ----------- | -------------------------------- |
| `shape`  | `'rect' \| 'circle' \| 'text'` | `'rect'`    | Placeholder geometry.            |
| `width`  | `string \| undefined`          | `undefined` | CSS width value.                 |
| `height` | `string \| undefined`          | `undefined` | CSS height value.                |
| `radius` | `string \| undefined`          | `undefined` | Optional border-radius override. |

## Example

```html
<n-skeleton shape="circle" width="40px" height="40px" />
<n-skeleton shape="text" width="12rem" />
<n-skeleton width="100%" height="160px" radius="12px" />
```

## Accessibility Notes

- Mark loading regions with `aria-busy` in the parent component.
- Do not leave skeletons on screen after an error; show `NEmptyState` or `NAlert`.
- Match skeleton dimensions to the final layout to avoid visual shift.
