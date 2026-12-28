# NDrawerService

`NDrawerService` opens Angular components or templates in a side or edge drawer.

## Status

| Item             | Status                            |
| ---------------- | --------------------------------- |
| Package          | `@neuralangular/angular-ui@0.1.2` |
| Public import    | Root package entry only           |
| Component status | Shipped                           |
| Source           | `packages/ui/src/drawer`          |

## Import

```ts
import {
  NDrawerRef,
  NDrawerService,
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
drawer.open(componentOrTemplate, config);
```

| Config                 | Type                                                                   | Default     | Description                                                                       |
| ---------------------- | ---------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------- |
| `title`                | `string \| undefined`                                                  | `undefined` | Drawer title.                                                                     |
| `ariaLabel`            | `string \| undefined`                                                  | `undefined` | Accessible name of a drawer without a title.                                      |
| `description`          | `string \| undefined`                                                  | `undefined` | Supporting description.                                                           |
| `data`                 | `TData \| undefined`                                                   | `undefined` | Data injected as `N_DRAWER_DATA`.                                                 |
| `position`             | `'start' \| 'end' \| 'left' \| 'right' \| 'top' \| 'bottom' \| 'full'` | `'end'`     | Drawer edge, or the whole screen. `start` and `end` follow the reading direction. |
| `size`                 | `'sm' \| 'md' \| 'lg' \| 'xl'`                                         | `'md'`      | Width of a drawer at the left or right.                                           |
| `closeOnBackdropClick` | `boolean`                                                              | `true`      | Closes on backdrop click.                                                         |
| `closeOnEscape`        | `boolean`                                                              | `true`      | Closes on Escape.                                                                 |
| `showCloseButton`      | `boolean`                                                              | `true`      | Shows the close button in the shell.                                              |
| `panelClass`           | `string \| string[]`                                                   | `undefined` | Additional overlay panel classes.                                                 |

## Example

```ts
const ref = this.drawer.open(ProjectInspectorComponent, {
  title: 'Project inspector',
  position: 'end',
  size: 'lg',
  data: { projectId },
});

ref.afterClosed().subscribe((result) => {
  // handle result
});
```

`afterClosed()` emits the result once and completes. Closing through browser history navigation emits `undefined`.

The focus goes to the first control of the drawer, or to the drawer itself when it only has text, and returns to the trigger when it closes.

## Related Components

- `NDialogService`
- `NPopoverDirective`
- `provideNeuralOverlay`
