// #region config
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  type ApplicationConfig,
  inject,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  RedirectCommand,
  Router,
  withComponentInputBinding,
  withErrorBoundaries,
  withHashLocation,
  withNavigationErrorHandler,
  withRouterResources,
  withViewTransitions,
} from '@angular/router';
import { provideNeuralIcons } from '@neuralangular/angular-ui';
import { routes } from './app.routes';
import { fakeBackend } from './core/fake-backend';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideNeuralIcons(),
    provideHttpClient(withInterceptors([fakeBackend])),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions(),
      // Only because this demo is embedded in a static page.
      withHashLocation(),
      // Developer preview: used by /labs, not by the core screens.
      withRouterResources(),
      withErrorBoundaries(),
      withNavigationErrorHandler(
        () => new RedirectCommand(inject(Router).parseUrl('/not-found')),
      ),
    ),
  ],
};
// #endregion
