import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { provideNeuralServerRuntime } from '@neural/angular-ssr';
import { createNeuralVercelRuntimeOptions } from '@neuralangular/angular-adapters/vercel';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    provideNeuralServerRuntime(() => {
      if (process.env['VERCEL']) {
        return createNeuralVercelRuntimeOptions(process.env);
      }

      const port = process.env['PORT'] ?? '4000';
      return {
        allowedHosts: [`localhost:${port}`, `127.0.0.1:${port}`],
        trustProxyHeaders: false,
        canonicalOrigin: `http://localhost:${port}`,
      };
    }),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
