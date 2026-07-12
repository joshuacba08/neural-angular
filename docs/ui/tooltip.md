# NTooltipDirective

`NTooltipDirective` shows a small text tooltip on hover and focus.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped                           |
| Source           | `packages/ui/src/tooltip`         |

## Import

```ts
import {
  NTooltipDirective,
  provideNeuralOverlay,
} from '@neuralangular/angular-ui';
```

## API

| Input alias         | Type                                     | Default | Description                 |
| ------------------- | ---------------------------------------- | ------- | --------------------------- |
| `nTooltip`          | `string`                                 | `''`    | Tooltip text.               |
| `nTooltipPosition`  | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'` | Preferred position.         |
| `nTooltipDisabled`  | `boolean`                                | `false` | Disables tooltip behavior.  |
| `nTooltipShowDelay` | `number`                                 | `120`   | Show delay in milliseconds. |
| `nTooltipHideDelay` | `number`                                 | `80`    | Hide delay in milliseconds. |

## Example

```html
<button type="button" nTooltip="Archive project" nTooltipPosition="bottom">
  Archive
</button>
```

## Usage Notes

- Tooltips are plain text only.
- Use `NPopoverDirective` for richer or interactive content.
- Register `provideNeuralOverlay()` once in the application providers.

## Related Components

- `NPopoverDirective`
- `NButton`
- `provideNeuralOverlay`
