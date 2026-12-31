import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const typesDir = join(root, 'packages/ssr/dist/types');
const main = readTypeFile('neuralangular-angular-ssr.d.ts');
const cache = readTypeFile('neuralangular-angular-ssr-cache.d.ts');
const testing = readTypeFile('neuralangular-angular-ssr-testing.d.ts');
const server = readTypeFile('neuralangular-angular-ssr-server.d.ts');

for (const exportName of [
  'provideNeuralServerRuntime',
  'provideNeuralHydration',
  'provideNeuralLocalApi',
  'NeuralLocalApiContext',
  'defineNeuralServerRoutes',
  'neuralRoute',
  'normalizeNeuralServerPath',
  'NEURAL_REQUEST_CONTEXT',
  'injectNeuralRequestContext',
  'injectRequiredNeuralRequestContext',
  'createNeuralRequestContext',
  'defineNeuralRequestDomains',
  'NeuralRequestDomains',
  'NeuralRequestContextOptionsFactory',
  'NeuralServerRuntimeOptionsFactory',
  'NeuralProxyTrust',
  'createNeuralEtag',
  'NeuralPageCachePreset',
  'NeuralAssetCachePreset',
]) {
  assert.ok(
    main.includes(exportName),
    `Main SSR API is missing ${exportName}.`,
  );
}

assert.equal(
  main.includes('provideNeuralServerRendering'),
  false,
  "Angular's provideServerRendering() must stay the only rendering provider.",
);

for (const exportName of [
  'cachePolicyToHeaders',
  'serializeCacheControl',
  'validateCachePolicy',
  'normalizeVary',
  'createNeuralEtag',
  'NeuralPageCachePreset',
  'NeuralAssetCachePreset',
]) {
  assert.ok(cache.includes(exportName), `Cache API is missing ${exportName}.`);
}

for (const exportName of [
  'createNeuralMockRequest',
  'createNeuralMockRequestContext',
  'expectSafePrivateCache',
]) {
  assert.ok(
    testing.includes(exportName),
    `Testing API is missing ${exportName}.`,
  );
}

for (const exportName of [
  'defineNeuralServerEnv',
  'neuralEnv',
  'NeuralSecret',
  'NeuralServerEnvError',
  'assertNeuralServerOnly',
  'NEURAL_SERVER_ONLY_MARKER',
  'NEURAL_PUBLIC_ENV_PREFIX',
  'defineNeuralApiRoute',
  'NeuralApiError',
  'assertNeuralSameOrigin',
  'toNeuralNodeHandler',
  'createNeuralMemoryRateLimitStore',
  'createNeuralUpstashRateLimitStore',
  'createNeuralRedisRateLimitStore',
  'NEURAL_RATE_LIMIT_SCRIPT',
  'describeNeuralServerEnv',
  'NEURAL_VERIFY_SCHEMA_ENV',
  'NeuralRateLimitStore',
  'redactNeuralSecrets',
  'registerNeuralSecretValue',
  'describeNeuralError',
]) {
  assert.ok(
    server.includes(exportName),
    `Server API is missing ${exportName}.`,
  );
}

assert.equal(
  main.includes('defineNeuralServerEnv'),
  false,
  'Server-only APIs must stay out of the main SSR entry.',
);

console.log('Neural SSR API check passed.');

function readTypeFile(fileName) {
  return readFileSync(join(typesDir, fileName), 'utf8');
}
