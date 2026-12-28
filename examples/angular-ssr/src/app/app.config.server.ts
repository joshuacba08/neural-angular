import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import {
  defineNeuralRequestDomains,
  provideNeuralServerRuntime,
} from '@neural/angular-ssr';
import { createNeuralVercelRuntimeOptions } from '@neuralangular/angular-adapters/vercel';
import { provideLocalApi } from '@neuralangular/angular-api/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const port = process.env['PORT'] ?? '4000';
const vercelRuntime = createNeuralVercelRuntimeOptions(process.env);
const hosts = process.env['VERCEL']
  ? (vercelRuntime.allowedHosts ?? [])
  : [`localhost:${port}`, `127.0.0.1:${port}`];
const domains = hosts.length
  ? defineNeuralRequestDomains(
      hosts.map((host) => ({ hosts: [host], locales: ['en-US', 'es-AR'] })),
    )
  : undefined;
const runtime = process.env['VERCEL']
  ? createNeuralVercelRuntimeOptions(process.env, {
      allowedHosts: hosts,
      domains,
    })
  : {
      domains,
      trustProxyHeaders: false as const,
      canonicalOrigin: `http://localhost:${port}`,
    };

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    provideNeuralServerRuntime(runtime),
    // Uses the routes that server.ts passes with each page.
    provideLocalApi(),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
