import {
  defineNeuralServerRoutes,
  neuralRoute,
  type ServerRoute,
} from '@neuralangular/angular-ssr';

export const serverRoutes: ServerRoute[] = defineNeuralServerRoutes([
  neuralRoute.prerender(''),
  neuralRoute.server('product/:slug', { cache: 'public-swr' }),
  neuralRoute.client('dashboard', { cache: 'private-no-store' }),
]);
