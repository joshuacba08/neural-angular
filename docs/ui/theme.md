# Theme

The Neural Angular theme layer applies the active light or dark theme to the document root and exposes a small Angular provider/service API for app-level control.

## Status

| Item          | Status                            |
| ------------- | --------------------------------- |
| Package       | `@neuralangular/angular-ui@0.1.2` |
| Public import | Root package entry only           |
| API status    | Shipped                           |
| Source        | `packages/ui/src/theme/`          |

## Import

```ts
import {
  NeuralThemeService,
  provideNeuralTheme,
  type NeuralThemeName,
} from '@neuralangular/angular-ui';
```

Per-component subpath imports are not part of the published export map in `0.1.2`.

## Provider

Register `provideNeuralTheme()` once at application bootstrap:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideNeuralTheme } from '@neuralangular/angular-ui';

export const appConfig: ApplicationConfig = {
  providers: [
    provideNeuralTheme({
      defaultTheme: 'system',
      storage: true,
      storageKey: 'n-theme-preference',
    }),
  ],
};
```

## Configuration

| Option         | Type                            | Default          | Description                                  |
| -------------- | ------------------------------- | ---------------- | -------------------------------------------- |
| `defaultTheme` | `'dark' \| 'light' \| 'system'` | `'dark'`         | Initial theme preference.                    |
| `storage`      | `boolean`                       | `false`          | Persists user preference in `localStorage`.  |
| `storageKey`   | `string`                        | `'neural-theme'` | Storage key used when persistence is active. |

## Service

`NeuralThemeService` exposes:

| Member       | Type                               | Description                            |
| ------------ | ---------------------------------- | -------------------------------------- |
| `theme`      | `Signal<NeuralThemeName>`          | Current configured theme value.        |
| `initialize` | `() => void`                       | Applies stored or default theme.       |
| `setTheme`   | `(theme: NeuralThemeName) => void` | Updates and optionally persists theme. |
| `getTheme`   | `() => NeuralThemeName`            | Reads the current theme value.         |

## Runtime Behavior

In the browser, the service sets these attributes/classes on `<html>`:

```html
<html data-n-theme="dark" class="n-theme-dark"></html>
```

For `defaultTheme: 'system'`, the service resolves the active mode with `prefers-color-scheme`. On the server, initialization updates Angular signal state but does not touch browser-only APIs.

## High Contrast

With a contrast theme of the system (`forced-colors: active`), the browser chooses the colors, in the dark theme and in the light one. The components keep their focus, selection, errors and values visible. The shared rules are in `styles/neural-high-contrast.css`, and each component has the rules for its own graphics.

When you add a component, check its states with forced colors and add it to `fixtures/external-angular-ui-consumer/high-contrast-fields.ts`. The tests compare its pictures.

## Right to Left

The components follow the `dir` attribute of the page or of any element. `--n-dir` is `1` from left to right and `-1` from right to left, for transforms, angles and gradients: `translateX(calc(4px * var(--n-dir)))`. For everything else, use logical properties such as `margin-inline-start`.

When you add a component:

- Read the arrow keys with `logicalKey()` and the side of a drag with `isRtl()`, from `overlay/direction.ts`.
- Pass `direction: directionOf(host)` to `Overlay.create()`, or add `provideHostDirection()` to the providers if it uses `cdkConnectedOverlay`.
- Wrap numbers, codes and shortcuts in `<bdi dir="ltr">`.
- Add it to `fixtures/external-angular-ui-consumer/right-to-left-fields.ts`.

## Example

```ts
import { Component, inject } from '@angular/core';
import { NeuralThemeService } from '@neuralangular/angular-ui';

@Component({
  selector: 'app-theme-toggle',
  template: `
    <button type="button" (click)="theme.setTheme('light')">Light</button>
    <button type="button" (click)="theme.setTheme('dark')">Dark</button>
    <button type="button" (click)="theme.setTheme('system')">System</button>
  `,
})
export class ThemeToggle {
  readonly theme = inject(NeuralThemeService);
}
```

## Related Docs

- [tokens.md](./tokens.md) for the public `--n-*` design token layer.
- [getting-started.md](./getting-started.md) for package setup.
