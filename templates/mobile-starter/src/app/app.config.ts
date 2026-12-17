import {
  type ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withHashLocation,
} from '@angular/router';
import { provideNeuralMobile } from '@neuralangular/angular-mobile';
import {
  provideNeuralIcons,
  provideNeuralOverlay,
  provideNeuralTheme,
} from '@neuralangular/angular-ui';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // The phone has no server to resolve URLs, so the routes live in the hash.
    provideRouter(routes, withHashLocation(), withComponentInputBinding()),
    provideNeuralTheme({ defaultTheme: 'system', storage: true }),
    provideNeuralIcons(),
    provideNeuralOverlay(),
    provideNeuralMobile(),
  ],
};
