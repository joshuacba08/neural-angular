import { defineNeuralServerRoutes, neuralRoute, type ServerRoute } from '@neural/angular-ssr';

export const serverRoutes: ServerRoute[] = defineNeuralServerRoutes([
  neuralRoute.prerender('', { cache: 'public-static' }),
  neuralRoute.prerender('docs', { cache: 'public-static' }),
  neuralRoute.server('product/:slug', {
    cache: 'public-swr',
    headers: {
      Vary: 'Accept-Language',
    },
  }),
  neuralRoute.server('products/new', { cache: 'private-no-store' }),
  // The same product with its first read on the server, and in the browser.
  neuralRoute.server('ssr/products/:id', { cache: 'private-no-store' }),
  neuralRoute.server('ssr/account', { cache: 'private-no-store' }),
  neuralRoute.client('products/:id', { cache: 'private-no-store' }),
  neuralRoute.client('express/products/:id', { cache: 'private-no-store' }),
  neuralRoute.server('account', { cache: 'private-no-store' }),
  neuralRoute.client('studio/**', { cache: 'private-no-store' }),
  neuralRoute.server('hydration/basic', { cache: 'public-short' }),
  neuralRoute.server('hydration/event-replay', { cache: 'public-short' }),
  neuralRoute.server('hydration/interaction', { cache: 'public-short' }),
  neuralRoute.server('hydration/viewport', { cache: 'public-short' }),
  neuralRoute.server('hydration/idle', { cache: 'public-short' }),
  neuralRoute.client('hydration/client-only', { cache: 'private-no-store' }),
  neuralRoute.server('data/public', { cache: 'public-short' }),
  neuralRoute.server('data/private', { cache: 'private-no-store' }),
  neuralRoute.server('security/canary', { cache: 'private-no-store' }),
  neuralRoute.server('concurrency', {
    cache: 'private-no-store',
    headers: {
      Vary: 'Accept-Language',
    },
  }),
  neuralRoute.server('not-found', {
    cache: 'public-short',
    status: 404,
  }),
  neuralRoute.server('**', {
    cache: 'public-short',
    status: 404,
  }),
]);
