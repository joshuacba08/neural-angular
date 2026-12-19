# @neuralangular/angular-mobile

Connects an Angular app that uses `@neuralangular/angular-ui` to the phone with
[Capacitor](https://capacitorjs.com). One provider gives the app:

- **Back button:** closes what is open, then goes back, then leaves the app.
- **System bars:** their icons follow the light or dark theme of the app.
- **Keyboard:** a signal tells you when it is open.
- **Haptics:** short vibrations for touches and results.

In a browser or on a server it does nothing, so you can develop with `ng serve`.

## Requirements

- Angular 22 with the router.
- `@neuralangular/angular-ui` 0.3.0 or later, with `provideNeuralTheme()` and
  `provideNeuralOverlay()`.
- Capacitor 9. It is tested on an Android 16 emulator, not yet on iOS.

## Install

```sh
npm install @neuralangular/angular-mobile @capacitor/core @capacitor/app @capacitor/keyboard @capacitor/haptics
npx cap sync
```

The Capacitor plugins must be dependencies of your app. `cap sync` does not add
to the native project the plugins that other packages install.

## Use

```ts
import { provideNeuralMobile } from '@neuralangular/angular-mobile';

export const appConfig: ApplicationConfig = {
  providers: [
    // Router, theme, icons, and overlay providers
    provideNeuralMobile(),
  ],
};
```

Set `homeUrl` if your first screen is not `/`. Use the URL after redirects:

```ts
provideNeuralMobile({ homeUrl: '/inbox' });
```

Inject `NeuralMobileService` where you need the phone:

```ts
protected readonly mobile = inject(NeuralMobileService);

protected save(): void {
  this.mobile.haptic('success');
}
```

```html
@if (!mobile.keyboardOpen()) {
<n-bottom-nav>...</n-bottom-nav>
}
```

| Member            | Description                                                                       |
| ----------------- | --------------------------------------------------------------------------------- |
| `isNative`        | `true` in an Android or iOS app.                                                  |
| `platform`        | `'android'`, `'ios'`, or `'web'`.                                                 |
| `keyboardOpen`    | Signal that is `true` while the on-screen keyboard is open.                       |
| `haptic(type)`    | Vibrates: `light` (default), `medium`, `heavy`, `success`, `warning`, or `error`. |
| `onBack(handler)` | Adds a step to the Android back button. Returns a function that removes it.       |

## Back button

Each press does the first of these that applies:

1. Closes the open dialog, drawer, sheet, menu, list, or calendar. A dialog that
   does not close with Escape stays open.
2. Runs the handlers of `onBack()`, the last one added first, until one returns
   `true`.
3. On `homeUrl`, sends the app to the background.
4. Goes back in the history, or to `homeUrl` if the app opened on this screen.

Use `onBack()` for steps that are not in the URL:

```ts
constructor() {
  const remove = this.mobile.onBack(() => {
    if (this.step() === 0) {
      return false;
    }
    this.step.update((step) => step - 1);
    return true;
  });
  inject(DestroyRef).onDestroy(remove);
}
```

Non-modal dialogs and drawers have no backdrop, so the back button does not stop
at them.

## Known limits

Android WebViews older than version 140 cannot draw behind the system bars.
There, the bars follow the light or dark mode of Android, not the theme of the
app.

To start a new app, use [the starter](https://github.com/joshuacba08/neural-angular/tree/main/templates/mobile-starter).
For more components, see
[the example app](https://github.com/joshuacba08/neural-angular/tree/develop/examples/mobile-capacitor).
