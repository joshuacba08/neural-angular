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

| Input alias         | Type                                                         | Default  | Description                                                         |
| ------------------- | ------------------------------------------------------------ | -------- | ------------------------------------------------------------------- |
| `nTooltip`          | `string`                                                     | `''`     | Tooltip text.                                                       |
| `nTooltipPosition`  | `'top' \| 'bottom' \| 'start' \| 'end' \| 'left' \| 'right'` | `'top'`  | Preferred position. `start` and `end` follow the reading direction. |
| `nTooltipEvent`     | `'both' \| 'hover' \| 'focus'`                               | `'both'` | Interaction that shows it.                                          |
| `nTooltipDisabled`  | `boolean`                                                    | `false`  | Disables tooltip behavior.                                          |
| `nTooltipShowDelay` | `number`                                                     | `120`    | Show delay in milliseconds.                                         |
| `nTooltipHideDelay` | `number`                                                     | `80`     | Hide delay in milliseconds.                                         |

## Example

```html
<button type="button" nTooltip="Archive project" nTooltipPosition="bottom">
  Archive
</button>
```

## Usage Notes

- Tooltips are plain text only. A long text uses several lines.
- If the text changes while the tooltip is open, the new one appears at once.
- The tooltip stays open while the pointer is over it. Escape closes it.
- Use `NPopoverDirective` for richer or interactive content.
- Register `provideNeuralOverlay()` once in the application providers.

## Related Components

- `NPopoverDirective`
- `NButton`
- `provideNeuralOverlay`
