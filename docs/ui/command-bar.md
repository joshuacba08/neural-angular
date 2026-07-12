# NCommandBar

`NCommandBar` is a horizontal action and filter strip for dense application screens.

## Status

| Item             | Status                                                 |
| ---------------- | ------------------------------------------------------ |
| Package          | `@neuralangular/angular-ui@0.1.2`                      |
| Public import    | Root package entry only                                |
| Component status | Shipped                                                |
| Source           | `packages/ui/src/command-bar/command-bar.component.ts` |

## Import

```ts
import { NCommandBar } from '@neuralangular/angular-ui';
```

## API

| Input     | Type                                        | Default         | Description             |
| --------- | ------------------------------------------- | --------------- | ----------------------- |
| `density` | `'comfortable' \| 'compact'`                | `'comfortable'` | Bar height and padding. |
| `align`   | `'start' \| 'center' \| 'end' \| 'between'` | `'start'`       | Main-axis alignment.    |

## Example

```html
<n-command-bar align="between">
  <div nCommandGroup>
    <n-button size="sm">Run</n-button>
    <n-button size="sm" variant="ghost">Pause</n-button>
  </div>

  <div nCommandGroup>
    <n-chip [selected]="true">Active</n-chip>
    <n-chip>Queued</n-chip>
  </div>
</n-command-bar>
```

## Usage Notes

- Project real controls such as buttons, chips, selects, and inputs.
- Use `[nCommandGroup]` or `.n-command-group` to group related controls.
- Keep command bars dense and task-focused.

## Related Components

- `NButton`
- `NChip`
- `NSelect`
- `NToolbar`
