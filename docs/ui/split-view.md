# NSplitView

`NSplitView` creates a resizable two-pane layout. Use it for editors, inspectors, side-by-side previews, data detail views, and comparison workflows.

## Status

| Item             | Status                                               |
| ---------------- | ---------------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`                    |
| Public import    | Root package entry only                              |
| Component status | Shipped                                              |
| Source           | `packages/ui/src/split-view/split-view.component.ts` |

## Import

```ts
import { NSplitView } from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## API

| Input         | Type                         | Default        | Description                         |
| ------------- | ---------------------------- | -------------- | ----------------------------------- |
| `direction`   | `'horizontal' \| 'vertical'` | `'horizontal'` | Resize axis and pane arrangement.   |
| `initialSize` | `number`                     | `50`           | Initial first-pane size percentage. |
| `minSize`     | `number`                     | `15`           | Minimum first-pane size percentage. |
| `maxSize`     | `number`                     | `85`           | Maximum first-pane size percentage. |

## Example

```html
<n-split-view [initialSize]="62" [minSize]="30" [maxSize]="80">
  <section>Editor</section>
  <aside>Preview</aside>
</n-split-view>
```

## Notes

- Project exactly two primary panes.
- Keep pane content independently scrollable when it can overflow.
- Choose vertical direction only when height is stable.
