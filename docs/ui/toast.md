# NToastService

`NToastService` shows transient overlay notifications.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped                           |
| Source           | `packages/ui/src/toast`           |

## Import

```ts
import { NToastService, provideNeuralOverlay } from '@neuralangular/angular-ui';
```

## Setup

```ts
export const appConfig = {
  providers: [provideNeuralOverlay()],
};
```

## API

| Method                     | Description                          |
| -------------------------- | ------------------------------------ |
| `show(message, config)`    | Shows a neutral or configured toast. |
| `success(message, config)` | Shows a success toast.               |
| `info(message, config)`    | Shows an info toast.                 |
| `warning(message, config)` | Shows a warning toast.               |
| `danger(message, config)`  | Shows a danger toast.                |
| `dismissAll()`             | Dismisses all active toasts.         |

| Config        | Type                                                        | Default              |
| ------------- | ----------------------------------------------------------- | -------------------- |
| `title`       | `string \| undefined`                                       | `undefined`          |
| `icon`        | `string \| undefined`                                       | Variant default icon |
| `variant`     | `'neutral' \| 'success' \| 'info' \| 'warning' \| 'danger'` | `'neutral'`          |
| `duration`    | `number`                                                    | `4000`               |
| `position`    | `NToastPosition`                                            | `'bottom-end'`       |
| `dismissible` | `boolean`                                                   | `true`               |

## Example

```ts
this.toast.success('Project saved', {
  title: 'Saved',
  position: 'bottom-end',
});
```

## Behavior

- `top-start`, `top-end`, `bottom-start` and `bottom-end` follow the reading direction. `top-left`, `top-right`, `bottom-left` and `bottom-right` are always the same corners.
- Toasts in the same position stack by their height, and move when one closes.
- The time stops while the pointer or the focus is on a toast. `show()` returns an `NToastRef` with `dismiss()`, `pause()` and `resume()`.

## Related Components

- `NAlert`
- `NDialogService`
- `provideNeuralOverlay`
