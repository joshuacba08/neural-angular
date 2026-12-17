# Mobile example with Capacitor

An Angular app that uses `@neural/angular-ui` and `@neural/angular-mobile`, and
runs on Android inside a [Capacitor](https://capacitorjs.com) WebView.

## Requirements

- Node 24 or later (required by the Capacitor 9 CLI).
- JDK 21 and Android Studio. Gradle installs Android SDK 37 on the first build
  if you have accepted the SDK license.
- `ANDROID_HOME` set to the Android SDK folder.

An iOS build needs macOS, so this example has no `ios` folder yet.

## Commands

Run them from the workspace root.

| Command                                     | Result                                      |
| ------------------------------------------- | ------------------------------------------- |
| `pnpm nx run mobile-capacitor:serve`        | Opens the app in a browser on port 4300.    |
| `pnpm nx run mobile-capacitor:typecheck`    | Checks types against the built UI package.  |
| `pnpm nx run mobile-capacitor:android-run`  | Builds, installs and starts it on a device. |
| `pnpm nx run mobile-capacitor:android-open` | Builds it and opens it in Android Studio.   |

## How it is built

- The build is a static SPA with hash routes. There is no server in the app.
- Fonts come from `@fontsource`, so the app starts without a network.
- `provideNeuralMobile()`, from `packages/mobile`, connects the back button, the
  system bars, the keyboard and haptics. In a browser it does nothing.
- `--n-safe-*`, from the UI package, gives the space the system bars need.
- `n-app-bar` and `n-bottom-nav` frame the screens, and `n-bottom-sheet` shows
  the settings.
- The class `n-density-touch` in `src/index.html` raises small controls to 44px.
- WebViews older than 140 cannot draw behind the system bars. There, the bars
  follow the Android light or dark mode, not the theme chosen in the app.

## Gaps found in `packages/ui`

| Component | Gap                                                                      |
| --------- | ------------------------------------------------------------------------ |
| `n-shell` | 680px minimum height, border and radius: not full screen. See `app.css`. |
