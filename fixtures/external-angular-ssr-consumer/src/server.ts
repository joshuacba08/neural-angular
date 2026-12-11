import { createRequestHandler } from '@angular/ssr';
import {
  defineNeuralApiRoute,
  defineNeuralServerEnv,
  neuralEnv,
  toNeuralNodeHandler,
} from '@neuralangular/angular-ssr/server';

const env = defineNeuralServerEnv(
  { FIXTURE_API_KEY: neuralEnv.secret({ minLength: 16 }).optional() },
  { source: {} },
);

export const statusRoute = defineNeuralApiRoute({
  name: 'fixture-status',
  methods: ['GET'],
  handler: () => ({ configured: env.FIXTURE_API_KEY !== undefined }),
});

export const statusNodeHandler = toNeuralNodeHandler(statusRoute);

export default createRequestHandler(
  () => new Response('External Neural Angular SSR fixture'),
);
