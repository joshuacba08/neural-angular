import { defineNeuralServerEnv, neuralEnv } from '@neural/angular-ssr/server';

/**
 * Server-only configuration. Import it from server.ts and API handlers only:
 * anything under src/app also runs in the browser, and the build scan fails
 * if this module reaches the browser bundle.
 *
 * On Vercel, set these in Project Settings → Environment Variables and mark
 * secrets as Sensitive. Locally, use a .env file (see .env.example).
 */
export const serverEnv = defineNeuralServerEnv({
  // Optional so the example also runs without it. A real app would make its
  // provider key required: neuralEnv.secret({ minLength: 20 }).
  NEURAL_API_SECRET: neuralEnv.secret({ minLength: 16 }).optional(),
  // Shared rate limit counts. Without them, each server instance counts alone.
  UPSTASH_REDIS_REST_URL: neuralEnv.url({ allowLocalHttp: true }).optional(),
  UPSTASH_REDIS_REST_TOKEN: neuralEnv.secret({ minLength: 16 }).optional(),
});

if (
  (serverEnv.UPSTASH_REDIS_REST_URL === undefined) !==
  (serverEnv.UPSTASH_REDIS_REST_TOKEN === undefined)
) {
  throw new Error(
    'Set both UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, or neither.',
  );
}
