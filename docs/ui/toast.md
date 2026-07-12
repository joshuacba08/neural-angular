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
| `position`    | `NToastPosition`                                            | `'bottom-right'`     |
| `dismissible` | `boolean`                                                   | `true`               |

## Example

```ts
this.toast.success('Project saved', {
  title: 'Saved',
  position: 'bottom-right',
});
```

## Related Components

- `NAlert`
- `NDialogService`
- `provideNeuralOverlay`
