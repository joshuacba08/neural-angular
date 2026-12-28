# Overlay Foundation

The overlay foundation exposes the shared provider and utility types used by dialog, drawer, toast, tooltip, popover, command palette, and speed dial primitives.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped                           |
| Source           | `packages/ui/src/overlay`         |

## Import

```ts
import { provideNeuralOverlay } from '@neuralangular/angular-ui';
```

## Provider

Register the provider once when your app uses CDK overlay-backed Neural UI primitives:

```ts
export const appConfig = {
  providers: [provideNeuralOverlay()],
};
```

`provideNeuralOverlay()` imports Angular CDK `OverlayModule`.

## Public Utilities

| Symbol                                       | Purpose                                                                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `provideNeuralOverlay()`                     | Registers the CDK overlay module as environment providers.                                                    |
| `connectedPositions(position)`               | Returns fallback CDK connected positions for `top`, `bottom`, `left`, or `right`.                             |
| `connectedSide(position)`                    | Returns the side of the trigger for one of those positions.                                                   |
| `normalizePanelClass(baseClass, panelClass)` | Normalizes base and custom panel classes into an array.                                                       |
| `NOverlayPosition`                           | `'top' \| 'bottom' \| 'left' \| 'right' \| 'start' \| 'end'`. `start` and `end` follow the reading direction. |
| `NOverlayContentContext`                     | Template context shape used by overlay content APIs.                                                          |

## Related Components

- `NDialogService`
- `NDrawerService`
- `NToastService`
- `NTooltipDirective`
- `NPopoverDirective`
