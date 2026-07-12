import { mergeApplicationConfig, type ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { provideNeuralServerRuntime } from '@neuralangular/angular-ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const serverOnlyConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    provideNeuralServerRuntime({
      allowedHosts: ['localhost:4200', '127.0.0.1:4200'],
      canonicalOrigin: 'http://localhost:4200',
      trustProxyHeaders: false,
    }),
  ],
};

export const serverConfig = mergeApplicationConfig(appConfig, serverOnlyConfig);
