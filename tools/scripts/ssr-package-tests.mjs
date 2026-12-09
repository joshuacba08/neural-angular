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

const domains = ssr.defineNeuralRequestDomains([
  {
    hosts: ['Música.example', 'ar.example'],
    locales: ['es-ar', 'en'],
    canonicalOrigin: 'https://música.example',
  },
  { hosts: ['ca.example'], locales: ['en-CA', 'fr-CA'] },
  { hosts: ['tw.example:8443'], locales: ['zh-Hans', 'zh-Hant-HK'] },
]);
function siteContext(host, language, options = {}) {
  const request = new Request(`https://${host}/catalog`, {
    headers: language === undefined ? {} : { 'accept-language': language },
  });
  return ssr.createNeuralRequestContext({ domains, request, ...options });
}
const arOrigin = new URL('https://música.example').origin;
assert.equal(siteContext('ar.example', 'de').origin, arOrigin);
assert.equal(siteContext('música.example').locale, 'es-AR');
const globalOrigin = { canonicalOrigin: 'https://global.example' };
assert.equal(siteContext('ar.example', 'es', globalOrigin).origin, arOrigin);
assert.equal(
  siteContext('ca.example', 'en', globalOrigin).origin,
  globalOrigin.canonicalOrigin,
);
const portDomains = ssr.defineNeuralRequestDomains([
  { hosts: ['shop.example'], locales: ['en'] },
  { hosts: ['shop.example:443'], locales: ['fr'] },
]);
for (const [url, locale] of [
  ['http://shop.example', 'en'],
  ['https://shop.example', 'fr'],
  ['https://shop.example:443', 'fr'],
]) {
  const context = ssr.createNeuralRequestContext({
    request: new Request(url),
    domains: portDomains,
  });
  assert.equal(context.locale, locale);
}
for (const [header, locale] of [
  [undefined, 'en-CA'],
  ['de', 'en-CA'],
  ['en;q=0.3, fr-FR;q=0.9', 'fr-CA'],
  ['fr, en', 'fr-CA'],
  ['fr;q=bad, en', 'en-CA'],
  ['fr-CA;q=0, fr;q=1, *;q=0.2', 'en-CA'],
  ['*;q=0, fr-CA', 'fr-CA'],
  ['*;q=0', undefined],
  ['en;q=0, fr;q=0', undefined],
  ['fr_CA, xx;q=1.5, fr;q=0.9999', 'en-CA'],
])
  assert.equal(siteContext('ca.example', header).locale, locale, header);
assert.equal(siteContext('tw.example:8443', 'zh-Hant-TW').locale, 'zh-Hant-HK');
assert.equal(
  siteContext('ca.example', 'fr', { locale: 'en-ca' }).locale,
  'en-CA',
);
assert.throws(
  () => siteContext('ca.example', 'en', { locale: 'de' }),
  /not configured/,
);
assert.throws(() => siteContext('unknown.example'), /not configured/);
assert.throws(() => siteContext('tw.example'), /not configured/);
assert.throws(
  () => siteContext('ca.example', 'en', { allowedHosts: ['ar.example'] }),
  /not allowed/,
);
assert.throws(
  () =>
    ssr.defineNeuralRequestDomains([
      { hosts: ['ar.example', 'AR.example'], locales: ['en'] },
    ]),
  /Duplicate/,
);
assert.throws(
  () =>
    ssr.defineNeuralRequestDomains([{ hosts: ['ar.example'], locales: [] }]),
  /at least one/,
);
assert.throws(
  () =>
    ssr.defineNeuralRequestDomains([
      { hosts: ['ar.example'], locales: ['en_US'] },
    ]),
  RangeError,
);
assert.throws(
  () =>
    ssr.defineNeuralRequestDomains([
      {
        hosts: ['ar.example'],
        locales: ['es'],
        canonicalOrigin: 'https://ar.example/catalog',
      },
    ]),
  /without credentials/,
);
const portOnly = ssr.createNeuralRequestContext({
  domains,
  trustProxyHeaders: { headers: ['x-forwarded-port'] },
  request: new Request('https://tw.example:3000/', {
    headers: { 'x-forwarded-port': '8443' },
  }),
});
assert.equal(portOnly.host, 'tw.example:8443');
assert.equal(portOnly.origin, 'https://tw.example:8443');

const proxyDomains = ssr.provideNeuralServerRuntime({
  domains,
  allowedHosts: ['ar.example', 'ca.example'],
  trustProxyHeaders: {
    headers: ['x-forwarded-host', 'x-forwarded-proto'],
    trustedHops: 1,
  },
});
const domainContexts = await Promise.all(
  ['ar.example', 'ca.example', 'ar.example'].map(async (host) => {
    const request = new Request('http://internal.example:3000/catalog', {
      headers: {
        'x-forwarded-host': `untrusted.example, ${host}:443`,
        'x-forwarded-proto': 'https',
        'accept-language': 'fr-CA, es;q=0.8',
      },
    });
    const injector = createEnvironmentInjector([
      { provide: REQUEST, useValue: request },
      proxyDomains,
    ]);
    try {
      await Promise.resolve();
      const result = injector.get(ssr.NEURAL_REQUEST_CONTEXT);
      assert.equal(result.url.href, request.url);
      assert.equal(result.host, host + ':443');
      return result;
    } finally {
      injector.destroy();
    }
  }),
);
assert.deepEqual(
  domainContexts.map((c) => c.locale),
  ['es-AR', 'fr-CA', 'es-AR'],
);
assert.equal(domainContexts[0].origin, arOrigin);
assert.equal(domainContexts[1].origin, 'https://ca.example');
assert.equal(new Set(domainContexts.map((c) => c.id)).size, 3);
const prerenderInjector = createEnvironmentInjector([
  { provide: REQUEST, useValue: null },
  proxyDomains,
]);
try {
  assert.equal(prerenderInjector.get(ssr.NEURAL_REQUEST_CONTEXT), null);
} finally {
  prerenderInjector.destroy();
}
const untrusted = ssr.createNeuralRequestContext({
  domains,
  request: new Request('https://ca.example/', {
    headers: { 'x-forwarded-host': 'ar.example', 'accept-language': 'fr' },
  }),
});
assert.equal(untrusted.locale, 'fr-CA');
assert.equal(untrusted.host, 'ca.example');
assert.equal(
  ssr.createNeuralRequestContext({
    request: new Request('https://single.example/', {
      headers: { 'accept-language': 'es;q=0.1, fr-ca;q=0.9' },
    }),
  }).locale,
  'fr-CA',
);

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
