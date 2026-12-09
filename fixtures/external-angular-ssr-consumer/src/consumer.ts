import { provideServerRendering, withRoutes } from '@angular/ssr';
import {
  defineNeuralRequestDomains,
  defineNeuralServerRoutes,
  injectNeuralRequestContext,
  neuralRoute,
  normalizeNeuralServerPath,
  provideNeuralHydration,
  provideNeuralServerRuntime,
} from '@neuralangular/angular-ssr';
import {
  cachePolicyToHeaders,
  createNeuralEtag,
} from '@neuralangular/angular-ssr/cache';
import { createNeuralMockRequest } from '@neuralangular/angular-ssr/testing';

export const serverRoutes = defineNeuralServerRoutes([
  neuralRoute.prerender(''),
  neuralRoute.server('product/:slug', { cache: 'public-swr' }),
  neuralRoute.client('dashboard/**', { cache: 'private-no-store' }),
]);

export const serverProviders = [
  provideServerRendering(withRoutes(serverRoutes)),
  provideNeuralServerRuntime({
    domains: defineNeuralRequestDomains([
      {
        hosts: ['example.test', 'www.example.test'],
        locales: ['en', 'es'],
        canonicalOrigin: 'https://example.test',
      },
      { hosts: ['example.fr'], locales: ['fr', 'en'] },
    ]),
    trustProxyHeaders: false,
  }),
];

export const clientProviders = [
  provideNeuralHydration({
    eventReplay: true,
    transferCache: {
      includeHeaders: ['cache-control', 'etag'],
    },
  }),
];

export const explicitIncrementalHydrationProviders = [
  provideNeuralHydration({ incremental: true }),
];

export const disabledIncrementalHydrationProviders = [
  provideNeuralHydration({ incremental: false }),
];

export const normalizedPath = normalizeNeuralServerPath('/product/:slug');
export const publicHeaders = cachePolicyToHeaders('public-swr');
export const mockRequest = createNeuralMockRequest('https://example.test/');
export const maybeContext = injectNeuralRequestContext;
export const etag = createNeuralEtag('external consumer');
