# Neural Mobile starter

An Angular app for phones with [Neural Angular](https://github.com/joshuacba08/neural-angular)
and [Capacitor](https://capacitorjs.com). It runs in a browser and on Android.

## Requirements

- Node.js 24 or later.
- For Android: Android Studio, JDK 21, and the variable `ANDROID_HOME` with the
  path of the Android SDK.

## Start

```sh
npm install
npm start
```

Open `http://localhost:4200` and use the phone view of your browser tools.

## Run on Android

1. Set your `appId` and `appName` in `capacitor.config.json`. Do it first: the
   next step copies them to the Android project.
2. Create the Android project. Commit the `android` folder.

   ```sh
   npm run build
   npx cap add android
   ```

3. Build the app and start it on an emulator or a connected phone.

   ```sh
   npm run android
   ```

`npm run android:open` opens the project in Android Studio instead.

## What is inside

| Path                    | Contents                                                |
| ----------------------- | ------------------------------------------------------- |
| `src/index.html`        | Viewport for notches, and controls of 44 pixels.        |
| `src/styles.css`        | Fonts, Neural Angular styles, and the page layout.      |
| `src/app/app.config.ts` | Providers for the router, the theme, and the phone.     |
| `src/app/app.ts`        | Top bar and bottom navigation.                          |
| `src/app/app.routes.ts` | Screens, their titles, and the ones with a back button. |
| `src/app/tasks`         | Sample list, detail, and form. The data is in memory.   |
| `src/app/pages`         | Home and settings.                                      |
| `capacitor.config.json` | Name, ID, and system bars of the Android app.           |

## Make it yours

- Change `name` in `package.json` and the title in `src/index.html`.
- Replace `src/app/tasks` with your first screen.
- Add a route with `data: { parent: '/url' }` to show a back button on it.
- Replace `public/favicon.svg`. The Android icon is in
  `android/app/src/main/res`.
