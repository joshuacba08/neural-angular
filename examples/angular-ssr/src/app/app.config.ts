import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { appRoutes } from './app.routes';
import { provideNeuralHydration } from '@neural/angular-ssr';
import {
  provideNeuralIcons,
  provideNeuralOverlay,
  provideNeuralTheme,
} from '@neural/angular-ui';

export const appConfig: ApplicationConfig = {
  providers: [
    provideNeuralHydration({
      eventReplay: true,
      transferCache: {
        includeHeaders: ['ETag', 'Cache-Control'],
        includeAuthenticatedRequests: false,
      },
    }),
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideNeuralTheme({
      defaultTheme: 'dark',
      storage: false,
    }),
    provideNeuralIcons(),
    provideNeuralOverlay(),
    provideRouter(appRoutes, withComponentInputBinding()),
  ],
};
