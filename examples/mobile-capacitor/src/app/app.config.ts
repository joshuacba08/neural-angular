import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import { provideNeuralMobile } from '@neural/angular-mobile';
import {
  provideNeuralIcons,
  provideNeuralOverlay,
  provideNeuralTheme,
} from '@neural/angular-ui';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // The WebView serves static files, so routes live in the hash.
    provideRouter(routes, withHashLocation()),
    provideNeuralTheme({ defaultTheme: 'system', storage: true }),
    provideNeuralIcons(),
    provideNeuralOverlay(),
    provideNeuralMobile(),
  ],
};
