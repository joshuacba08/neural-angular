# NToolbar

`NToolbar` is a responsive top bar with start, center, and end projection slots.

## Status

| Item             | Status                                         |
| ---------------- | ---------------------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2`              |
| Public import    | Root package entry only                        |
| Component status | Shipped                                        |
| Source           | `packages/ui/src/toolbar/toolbar.component.ts` |

## Import

```ts
import { NToolbar } from '@neuralangular/angular-ui';
```

## API

| Input      | Type                         | Default         | Description                 |
| ---------- | ---------------------------- | --------------- | --------------------------- |
| `density`  | `'comfortable' \| 'compact'` | `'comfortable'` | Toolbar height.             |
| `bordered` | `boolean`                    | `true`          | Adds a bottom border.       |
| `sticky`   | `boolean`                    | `false`         | Applies sticky positioning. |
| `ariaLabel` | `string` | `''` | Accessible name of the toolbar. |

## Example

```html
<n-toolbar [sticky]="true">
  <div nToolbarStart>
    <n-button variant="ghost" size="sm">Back</n-button>
  </div>

  <div nToolbarCenter>Workspace</div>

  <div nToolbarEnd>
    <n-button size="sm">Save</n-button>
  </div>
</n-toolbar>
```

## Related Components

- `NShell`
- `NSidebar`
- `NCommandBar`
