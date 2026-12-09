import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import '@angular/compiler';
import { HttpHeaders, HttpRequest } from '@angular/common/http';
import { createEnvironmentInjector, REQUEST } from '@angular/core';
import { RenderMode } from '@angular/ssr';

const bundle = findBundle('packages/ssr/dist/fesm2022');
const ssr = await import(pathToFileURL(bundle).href);

assert.equal(typeof ssr.defineNeuralServerRoutes, 'function');
assert.equal(typeof ssr.provideNeuralHydration, 'function');
assert.equal(typeof ssr.provideNeuralServerRuntime, 'function');
assert.equal(typeof ssr.normalizeNeuralServerPath, 'function');
assert.equal(typeof ssr.injectNeuralRequestContext, 'function');
assert.equal(typeof ssr.injectRequiredNeuralRequestContext, 'function');
assert.equal(typeof ssr.createNeuralEtag, 'function');
assert.equal(typeof ssr.serializeCacheControl, 'function');

for (const options of [
  undefined,
  { incremental: true, eventReplay: true },
  { incremental: false },
  { transferCache: { disabled: true } },
]) {
  assert.doesNotThrow(() => ssr.provideNeuralHydration(options));
}

const runtimeFactoryRequests = [];
ssr.provideNeuralServerRuntime((request) => {
  runtimeFactoryRequests.push(request.url);
  return {
    allowedHosts: [new URL(request.url).host],
    locale: request.headers.get('x-neural-locale') ?? undefined,
  };
});
assert.deepEqual(runtimeFactoryRequests, []);

const requestScopedRuntime = ssr.provideNeuralServerRuntime((request) => ({
  allowedHosts: [new URL(request.url).host],
  locale: request.headers.get('x-neural-locale') ?? undefined,
}));
const alphaInjector = createEnvironmentInjector([
  {
    provide: REQUEST,
    useValue: new Request('https://alpha.runtime.test/path', {
      headers: { 'x-neural-locale': 'es-ES' },
    }),
  },
  requestScopedRuntime,
]);
const betaInjector = createEnvironmentInjector([
  {
    provide: REQUEST,
    useValue: new Request('https://beta.runtime.test/path', {
      headers: { 'x-neural-locale': 'ja-JP' },
    }),
  },
  requestScopedRuntime,
]);
const alphaRuntimeContext = alphaInjector.get(ssr.NEURAL_REQUEST_CONTEXT);
const betaRuntimeContext = betaInjector.get(ssr.NEURAL_REQUEST_CONTEXT);
assert.equal(alphaRuntimeContext.host, 'alpha.runtime.test');
assert.equal(alphaRuntimeContext.locale, 'es-ES');
assert.equal(betaRuntimeContext.host, 'beta.runtime.test');
assert.equal(betaRuntimeContext.locale, 'ja-JP');
assert.notEqual(alphaRuntimeContext.id, betaRuntimeContext.id);
alphaInjector.destroy();
betaInjector.destroy();

const swr = ssr.neuralCache.publicSwr({
  sharedMaxAge: 120,
  staleWhileRevalidate: 600,
});
assert.equal(
  ssr.serializeCacheControl(swr),
  'public, max-age=0, s-maxage=120, stale-while-revalidate=600',
);

assert.throws(
  () => ssr.serializeCacheControl({ visibility: 'public', noStore: true }),
  /cannot combine public visibility with no-store/,
);
assert.throws(
  () => ssr.serializeCacheControl({ visibility: 'private', sharedMaxAge: 120 }),
  /private visibility with s-maxage/,
);
assert.throws(
  () =>
    ssr.serializeCacheControl({
      visibility: 'private',
      noStore: true,
      maxAge: 60,
    }),
  /no-store with maxAge/,
);
assert.throws(
  () =>
    ssr.serializeCacheControl({
      visibility: 'public',
      immutable: true,
      mustRevalidate: true,
    }),
  /must-revalidate with immutable/,
);
assert.throws(
  () => ssr.cachePolicyToHeaders({ visibility: 'public', vary: ['Cookie'] }),
  /cannot vary on Cookie/,
);
assert.throws(
  () => ssr.cachePolicyToHeaders({ visibility: 'public', etag: 'bad-etag' }),
  /ETag value is invalid/,
);
assert.deepEqual(
  ssr.normalizeVary(['Accept-Language, Cookie', 'cookie', 'ACCEPT-language']),
  ['Accept-Language', 'Cookie'],
);
assert.throws(
  () => ssr.normalizeVary(['Origin\r\nX-Injected: value']),
  /invalid field name/,
);
assert.throws(
  () =>
    ssr.neuralRoute.server('account', {
      cache: 'public-swr',
      headers: { vary: 'Origin, cOoKiE' },
    }),
  /cannot vary on Cookie/,
);
const sharedPolicy = ssr.neuralCache.publicSwr({ vary: ['Origin'] });
const localized = ssr.neuralRoute.server('localized', {
  cache: sharedPolicy,
  headers: {
    vArY: 'origin, Accept-Language',
    'cache-control': 'private, no-store',
  },
});
assert.deepEqual(localized.headers, {
  Vary: 'Accept-Language, Origin',
  'Cache-Control': 'private, no-store',
});
assert.deepEqual(sharedPolicy.vary, ['Origin']);
assert.equal(
  ssr.cachePolicyToHeaders({
    ...sharedPolicy,
    vary: ['Cookie, Origin'],
    allowPublicCookieVary: true,
  }).headers.Vary,
  'Cookie, Origin',
);

const weakEtagA = await ssr.createNeuralEtag('same body');
const weakEtagB = await ssr.createNeuralEtag('same body');
const strongEtag = await ssr.createNeuralEtag('same body', {
  strength: 'strong',
});
const weakEtagDifferent = await ssr.createNeuralEtag('different body');
assert.equal(weakEtagA, weakEtagB);
assert.notEqual(weakEtagA, weakEtagDifferent);
assert.match(weakEtagA, /^W\/"[A-Za-z0-9_-]+"$/);
assert.match(strongEtag, /^"[A-Za-z0-9_-]+"$/);

assert.equal(ssr.normalizeNeuralServerPath('/'), '');
assert.equal(ssr.normalizeNeuralServerPath(''), '');
assert.equal(ssr.normalizeNeuralServerPath('/product/:slug'), 'product/:slug');
assert.equal(ssr.normalizeNeuralServerPath('studio/**'), 'studio/**');
assert.equal(ssr.normalizeNeuralServerPath('**'), '**');
assert.throws(
  () => ssr.normalizeNeuralServerPath('https://evil.test/path'),
  /absolute URL/,
);
assert.throws(
  () => ssr.normalizeNeuralServerPath('product//slug'),
  /double slashes/,
);
assert.throws(
  () => ssr.normalizeNeuralServerPath('product?slug=x'),
  /query string/,
);
assert.throws(
  () => ssr.normalizeNeuralServerPath('product#details'),
  /fragment/,
);
assert.throws(
  () => ssr.normalizeNeuralServerPath('studio/**/edit'),
  /must end in/,
);

const routes = ssr.defineNeuralServerRoutes([
  ssr.neuralRoute.prerender('/', { cache: 'public-static' }),
  ssr.neuralRoute.server('/product/:slug', {
    cache: 'public-swr',
    status: 200,
  }),
  ssr.neuralRoute.client('/studio/**', { cache: 'private-no-store' }),
]);

assert.equal(routes[0].path, '');
assert.equal(routes[1].path, 'product/:slug');
assert.equal(routes[2].path, 'studio/**');
assert.equal(routes[0].renderMode, RenderMode.Prerender);
assert.equal(
  routes[1].headers['Cache-Control'],
  'public, max-age=0, s-maxage=300, stale-while-revalidate=3600',
);
assert.equal(routes[2].headers['Cache-Control'], 'private, no-store');

assert.throws(
  () =>
    ssr.defineNeuralServerRoutes([
      ssr.neuralRoute.server('duplicate'),
      ssr.neuralRoute.server('duplicate'),
    ]),
  /Duplicate Neural SSR route/,
);

const transferOptions = ssr.toAngularTransferCacheOptions({
  includeHeaders: ['ETag', 'Last-Modified', 'Cache-Control'],
  includeAuthenticatedRequests: false,
});

assert.deepEqual(transferOptions.includeHeaders, [
  'Cache-Control',
  'ETag',
  'Last-Modified',
]);
assert.throws(
  () => ssr.sanitizeTransferCacheHeaders(['Set-Cookie']),
  /cannot include sensitive header/,
);
assert.throws(
  () => ssr.sanitizeTransferCacheHeaders(['authorization']),
  /cannot include sensitive header/,
);
assert.equal(
  transferOptions.filter(
    new HttpRequest('GET', 'https://example.test/api/public'),
  ),
  true,
);
assert.equal(
  transferOptions.filter(
    new HttpRequest('POST', 'https://example.test/api/public'),
  ),
  false,
);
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

for (const options of [
  { credentials: 'include' },
  { headers: new HttpHeaders({ 'X-Auth-Token': 'private' }) },
]) {
  const request = new HttpRequest(
    'GET',
    'https://example.test/account',
    options,
  );
  assert.equal(transferOptions.filter(request), false);
  assert.equal(
    ssr
      .toAngularTransferCacheOptions({
        includeAuthenticatedRequests: true,
      })
      .filter(request),
    true,
  );
}

const contextA = ssr.createNeuralRequestContext({
  request: new Request('https://app.example.test/products', {
    headers: {
      'accept-language': 'es-ES,es;q=0.9',
      'x-forwarded-host': 'evil.test',
    },
  }),
  allowedHosts: ['app.example.test'],
  requestId: 'req-a',
});

assert.equal(contextA.id, 'req-a');
assert.equal(contextA.host, 'app.example.test');
assert.equal(contextA.origin, 'https://app.example.test');
assert.equal(contextA.locale, 'es-ES');
assert.equal(contextA.trustedProxy, false);

const proxiedContext = ssr.createNeuralRequestContext({
  request: new Request('https://internal.example.test/products', {
    headers: {
      'x-forwarded-host': 'public.example.test',
      'x-forwarded-proto': 'https',
      'x-forwarded-port': '443',
    },
  }),
  allowedHosts: ['public.example.test:443'],
  trustProxyHeaders: {
    headers: ['x-forwarded-host', 'x-forwarded-proto', 'x-forwarded-port'],
  },
  canonicalOrigin: 'https://canonical.example.test',
  requestId: 'req-proxy',
});

assert.equal(proxiedContext.id, 'req-proxy');
assert.equal(proxiedContext.host, 'public.example.test:443');
assert.equal(proxiedContext.origin, 'https://canonical.example.test');
assert.equal(proxiedContext.protocol, 'https:');
assert.equal(proxiedContext.trustedProxy, true);

assert.throws(
  () =>
    ssr.createNeuralRequestContext({
      request: new Request('https://bad.example.test/'),
      allowedHosts: ['app.example.test'],
    }),
  /not allowed/,
);
assert.throws(
  () =>
    ssr.createNeuralRequestContext({
      request: new Request('https://app.example.test/', {
        headers: { 'x-forwarded-host': 'a.example.test, b.example.test' },
      }),
      trustProxyHeaders: true,
    }),
  /multiple values/,
);
assert.throws(
  () => ssr.normalizeAndValidateHost('evil.test\r\nx-evil: 1'),
  /invalid control characters/,
);
assert.throws(
  () =>
    ssr.createNeuralRequestContext({
      request: new Request('https://app.example.test/'),
      canonicalOrigin: 'https://user:pass@example.test',
    }),
  /without credentials/,
);

const concurrentContexts = await Promise.all([
  Promise.resolve(
    ssr.createNeuralRequestContext({
      request: new Request('https://alpha.example.test/', {
        headers: { 'accept-language': 'es' },
      }),
      requestId: 'request-a',
      allowedHosts: ['alpha.example.test'],
    }),
  ),
  Promise.resolve(
    ssr.createNeuralRequestContext({
      request: new Request('https://beta.example.test/', {
        headers: { 'accept-language': 'ja' },
      }),
      requestId: 'request-b',
      allowedHosts: ['beta.example.test'],
    }),
  ),
]);

assert.deepEqual(
  concurrentContexts.map((context) => [
    context.id,
    context.host,
    context.locale,
    context.origin,
  ]),
  [
    ['request-a', 'alpha.example.test', 'es', 'https://alpha.example.test'],
    ['request-b', 'beta.example.test', 'ja', 'https://beta.example.test'],
  ],
);

console.log('Neural SSR package tests passed.');

function findBundle(distPath) {
  const full = resolve(distPath);
  const bundles = readdirSync(full)
    .filter(
      (entry) =>
        entry.endsWith('.mjs') &&
        !entry.includes('cache') &&
        !entry.includes('testing'),
    )
    .sort();

  if (bundles.length === 0) {
    throw new Error(
      `No package bundle found in ${distPath}. Run the build target first.`,
    );
  }

  return join(full, bundles[0]);
}
