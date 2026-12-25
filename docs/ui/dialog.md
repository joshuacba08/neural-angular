# NDialogService

`NDialogService` opens Angular components or templates in a centered CDK overlay dialog.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped                           |
| Source           | `packages/ui/src/dialog`          |

## Import

```ts
import {
  NDialogRef,
  NDialogService,
  provideNeuralOverlay,
} from '@neuralangular/angular-ui';
```

## Setup

```ts
export const appConfig = {
  providers: [provideNeuralOverlay()],
};
```

## API

```ts
dialog.open(componentOrTemplate, config);
```

| Config                 | Type                                           | Default     | Description                                  |
| ---------------------- | ---------------------------------------------- | ----------- | -------------------------------------------- |
| `title`                | `string \| undefined`                          | `undefined` | Dialog title.                                |
| `ariaLabel`            | `string \| undefined`                          | `undefined` | Accessible name of a dialog without a title. |
| `description`          | `string \| undefined`                          | `undefined` | Supporting description.                      |
| `data`                 | `TData \| undefined`                           | `undefined` | Data injected as `N_DIALOG_DATA`.            |
| `size`                 | `'sm' \| 'md' \| 'lg' \| 'xl' \| 'fullscreen'` | `'md'`      | Dialog size.                                 |
| `closeOnBackdropClick` | `boolean`                                      | `true`      | Closes on backdrop click.                    |
| `closeOnEscape`        | `boolean`                                      | `true`      | Closes on Escape.                            |
| `showCloseButton`      | `boolean`                                      | `true`      | Shows the close button in the shell.         |
| `panelClass`           | `string \| string[]`                           | `undefined` | Additional overlay panel classes.            |

## Example

```ts
const ref = this.dialog.open(ConfirmDeleteDialog, {
  title: 'Delete project',
  description: 'This action cannot be undone.',
  size: 'sm',
  data: { projectId },
});

ref.afterClosed().subscribe((result) => {
  // handle result
});
```

`afterClosed()` emits the result once and completes. Closing through browser history navigation emits `undefined`.

The focus goes to the first control of the dialog, or to the dialog itself when it only has text, and returns to the trigger when it closes. Add `cdkFocusInitial` to a control to start in it.

## Related Components

- `NDrawerService`
- `NToastService`
- `provideNeuralOverlay`
