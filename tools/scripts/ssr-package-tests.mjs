import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import '@angular/compiler';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { RenderMode } from '@angular/ssr';

const bundle = findBundle('packages/ssr/dist/fesm2022');
const ssr = await import(pathToFileURL(bundle).href);

assert.equal(typeof ssr.defineNeuralServerRoutes, 'function');
assert.equal(typeof ssr.provideNeuralHydration, 'function');
assert.equal(typeof ssr.serializeCacheControl, 'function');

const swr = ssr.neuralCache.publicSwr({ sharedMaxAge: 120, staleWhileRevalidate: 600 });
assert.equal(ssr.serializeCacheControl(swr), 'public, max-age=0, s-maxage=120, stale-while-revalidate=600');

assert.throws(
  () => ssr.serializeCacheControl({ visibility: 'public', noStore: true }),
  /cannot combine public visibility with no-store/,
);

const routes = ssr.defineNeuralServerRoutes([
  ssr.neuralRoute.prerender('', { cache: 'public-static' }),
  ssr.neuralRoute.server('product/:slug', { cache: 'public-swr', status: 200 }),
  ssr.neuralRoute.client('studio/**', { cache: 'private-no-store' }),
]);

assert.equal(routes[0].renderMode, RenderMode.Prerender);
assert.equal(routes[1].headers['Cache-Control'], 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
assert.equal(routes[2].headers['Cache-Control'], 'private, no-store');

assert.throws(
  () => ssr.defineNeuralServerRoutes([
    ssr.neuralRoute.server('duplicate'),
    ssr.neuralRoute.server('duplicate'),
  ]),
  /Duplicate Neural SSR route/,
);

const transferOptions = ssr.toAngularTransferCacheOptions({
  includeHeaders: ['ETag', 'Set-Cookie', 'Last-Modified', 'Cookie', 'Cache-Control'],
  includeAuthenticatedRequests: false,
});

assert.deepEqual(transferOptions.includeHeaders, ['Cache-Control', 'ETag', 'Last-Modified']);
assert.equal(transferOptions.filter(new HttpRequest('GET', 'https://example.test/api/public')), true);
assert.equal(transferOptions.filter(new HttpRequest('POST', 'https://example.test/api/public')), false);
assert.equal(
  transferOptions.filter(
    new HttpRequest('GET', 'https://example.test/api/private', {
      headers: new HttpHeaders({ Authorization: 'Bearer secret' }),
    }),
  ),
  false,
);
assert.equal(
  transferOptions.filter(
    new HttpRequest('GET', 'https://example.test/api/private', {
      withCredentials: true,
    }),
  ),
  false,
);

const contextA = ssr.createNeuralRequestContext({
  request: new Request('https://app.example.test/products', {
    headers: { 'accept-language': 'es-ES,es;q=0.9', 'x-forwarded-host': 'evil.test' },
  }),
  allowedHosts: ['app.example.test'],
  requestId: 'req-a',
});

assert.equal(contextA.id, 'req-a');
assert.equal(contextA.host, 'app.example.test');
assert.equal(contextA.origin, 'https://app.example.test');
assert.equal(contextA.locale, 'es-ES');
assert.equal(contextA.trustedProxy, false);

assert.throws(
  () =>
    ssr.createNeuralRequestContext({
      request: new Request('https://bad.example.test/'),
      allowedHosts: ['app.example.test'],
    }),
  /not allowed/,
);

console.log('Neural SSR package tests passed.');

function findBundle(distPath) {
  const full = resolve(distPath);
  const bundles = readdirSync(full)
    .filter((entry) => entry.endsWith('.mjs') && !entry.includes('cache') && !entry.includes('testing'))
    .sort();

  if (bundles.length === 0) {
    throw new Error(`No package bundle found in ${distPath}. Run the build target first.`);
  }

  return join(full, bundles[0]);
}
