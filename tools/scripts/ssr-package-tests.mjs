import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspect } from 'node:util';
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

testServerEntryIsStandalone();
await testServerEnv();
await testApiRoute();
await testSharedRateLimitStore();

console.log('Neural SSR package tests passed.');

function findBundle(distPath) {
  const full = resolve(distPath);
  const bundles = readdirSync(full)
    .filter(
      (entry) =>
        entry.endsWith('.mjs') &&
        !entry.includes('cache') &&
        !entry.includes('server') &&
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

async function testServerEnv() {
  const server = await import(
    pathToFileURL(
      resolve(
        'packages/ssr/dist/fesm2022/neuralangular-angular-ssr-server.mjs',
      ),
    ).href
  );
  const { defineNeuralServerEnv, neuralEnv, NeuralServerEnvError } = server;
  const value = 'sk-test-canary-0123456789abcdefghij';

  // The schema description for neural-verify holds formats, never values.
  const described = server.describeNeuralServerEnv({
    API_KEY: neuralEnv.secret({ minLength: 20, pattern: /^sk-[a-z0-9]+$/gi }),
    MODEL: neuralEnv.string({ default: 'demo' }),
    PORT_NUMBER: neuralEnv.integer().optional(),
  });
  assert.deepEqual(described, [
    {
      name: 'API_KEY',
      kind: 'secret',
      secret: true,
      required: true,
      hasDefault: false,
      minLength: 20,
      pattern: { source: '^sk-[a-z0-9]+$', flags: 'i' },
    },
    {
      name: 'MODEL',
      kind: 'string',
      secret: false,
      required: true,
      hasDefault: true,
    },
    {
      name: 'PORT_NUMBER',
      kind: 'integer',
      secret: false,
      required: false,
      hasDefault: false,
    },
  ]);
  {
    const { mkdtempSync, rmSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const dir = mkdtempSync(join(tmpdir(), 'neural-verify-schema-'));
    const file = join(dir, 'schema.jsonl');
    process.env.NEURAL_VERIFY_SCHEMA = file;
    try {
      assert.throws(
        () =>
          defineNeuralServerEnv(
            { SCHEMA_ONLY_KEY: neuralEnv.secret() },
            { source: { SCHEMA_ONLY_KEY: '' } },
          ),
        NeuralServerEnvError,
      );
      defineNeuralServerEnv(
        { SCHEMA_ONLY_KEY: neuralEnv.secret() },
        { source: { SCHEMA_ONLY_KEY: 'never-written-0123456789' } },
      );
      const written = readFileSync(file, 'utf8');
      assert.equal(
        written.trim().split('\n').length,
        2,
        'written before validation',
      );
      assert.equal(written.includes('never-written'), false);
      assert.equal(
        JSON.parse(written.split('\n')[0]).variables[0].name,
        'SCHEMA_ONLY_KEY',
      );
    } finally {
      delete process.env.NEURAL_VERIFY_SCHEMA;
      rmSync(dir, { recursive: true, force: true });
    }
  }

  const env = defineNeuralServerEnv(
    {
      OPENAI_API_KEY: neuralEnv.secret({ minLength: 20 }),
      OPENAI_MODEL: neuralEnv.string({ default: 'demo-model' }),
      OPENAI_BASE_URL: neuralEnv.url({ default: 'https://api.example.com/v1' }),
      RATE_LIMIT: neuralEnv.integer({ default: 10, min: 1 }),
      FEATURE_FLAG: neuralEnv.boolean({ default: false }),
      OPTIONAL_TOKEN: neuralEnv.secret().optional(),
    },
    { source: { OPENAI_API_KEY: `  ${value}\n`, RATE_LIMIT: '25' } },
  );

  // Secrets are only readable through reveal().
  assert.equal(env.OPENAI_API_KEY.reveal(), value);
  assert.equal(env.OPENAI_API_KEY.name, 'OPENAI_API_KEY');
  assert.equal(env.OPENAI_MODEL, 'demo-model');
  assert.equal(env.OPENAI_BASE_URL.href, 'https://api.example.com/v1');
  assert.equal(env.RATE_LIMIT, 25);
  assert.equal(env.FEATURE_FLAG, false);
  assert.equal(env.OPTIONAL_TOKEN, undefined);
  assert.ok(Object.isFrozen(env));
  assert.ok(Object.isFrozen(env.OPENAI_API_KEY));

  // Every common way of turning the secret into text redacts it.
  const secret = env.OPENAI_API_KEY;
  for (const rendered of [
    String(secret),
    `${secret}`,
    'key: ' + secret,
    JSON.stringify({ secret }),
    JSON.stringify(env),
    inspect(secret),
    inspect(env, { depth: 5 }),
    JSON.stringify({ ...secret }),
    JSON.stringify(Object.entries(secret)),
    JSON.stringify(structuredClone({ ...secret })),
  ]) {
    assert.equal(rendered.includes(value), false, `Secret leaked: ${rendered}`);
  }
  assert.ok(String(secret).includes('[redacted]'));
  assert.throws(
    () => Object.create(server.NeuralSecret.prototype).reveal(),
    /copy/,
  );

  // Missing and invalid values are listed together, without their values.
  const badValue = 'not a secret value with spaces';
  let thrown;
  try {
    defineNeuralServerEnv(
      {
        OPENAI_API_KEY: neuralEnv.secret(),
        SHORT_KEY: neuralEnv.secret({ minLength: 40 }),
        SPACED_KEY: neuralEnv.secret(),
        PORT: neuralEnv.integer({ max: 65535 }),
        MODE: neuralEnv.string({ oneOf: ['a', 'b'] }),
        API_URL: neuralEnv.url(),
        CREDENTIAL_URL: neuralEnv.url(),
        NEURAL_PUBLIC_TOKEN: neuralEnv.secret(),
        lower_case: neuralEnv.string(),
      },
      {
        source: {
          SHORT_KEY: 'short-secret-value',
          SPACED_KEY: badValue,
          PORT: '70000',
          MODE: 'c',
          API_URL: 'http://insecure.example.com',
          CREDENTIAL_URL: 'https://user:pass-value@example.com',
          NEURAL_PUBLIC_TOKEN: 'public-secret-value',
          lower_case: 'x',
        },
      },
    );
  } catch (error) {
    thrown = error;
  }
  assert.ok(thrown instanceof NeuralServerEnvError);
  assert.deepEqual(
    thrown.issues.map((issue) => issue.name),
    [
      'OPENAI_API_KEY',
      'SHORT_KEY',
      'SPACED_KEY',
      'PORT',
      'MODE',
      'API_URL',
      'CREDENTIAL_URL',
      'NEURAL_PUBLIC_TOKEN',
      'lower_case',
    ],
  );
  for (const leaked of [
    'short-secret-value',
    badValue,
    'pass-value',
    'public-secret-value',
  ]) {
    assert.equal(thrown.message.includes(leaked), false);
  }

  // URLs: https by default, http only for local services when allowed.
  const urlEnv = (value, options) =>
    defineNeuralServerEnv(
      { URL_VALUE: neuralEnv.url(options) },
      { source: { URL_VALUE: value } },
    ).URL_VALUE.href;
  assert.equal(
    urlEnv('http://127.0.0.1:8079', { allowLocalHttp: true }),
    'http://127.0.0.1:8079/',
  );
  assert.equal(
    urlEnv('http://localhost/', { allowLocalHttp: true }),
    'http://localhost/',
  );
  assert.throws(
    () => urlEnv('http://127.0.0.1:8079'),
    /URL_VALUE: must use https\.$/m,
  );
  assert.throws(
    () => urlEnv('http://redis.example.com', { allowLocalHttp: true }),
    /must use https\./,
  );

  // Empty values count as missing, as Vercel stores them.
  assert.throws(
    () =>
      defineNeuralServerEnv(
        { OPENAI_API_KEY: neuralEnv.secret() },
        { source: { OPENAI_API_KEY: '   ' } },
      ),
    /OPENAI_API_KEY: is required/,
  );

  // The default source is process.env.
  process.env.NEURAL_TEST_SERVER_ENV_SECRET = value;
  assert.equal(
    defineNeuralServerEnv({
      NEURAL_TEST_SERVER_ENV_SECRET: neuralEnv.secret(),
    }).NEURAL_TEST_SERVER_ENV_SECRET.reveal(),
    value,
  );
  delete process.env.NEURAL_TEST_SERVER_ENV_SECRET;

  // In a browser global scope the entry refuses to run.
  globalThis.window = globalThis;
  try {
    assert.throws(
      () => defineNeuralServerEnv({}, { source: {} }),
      new RegExp(server.NEURAL_SERVER_ONLY_MARKER),
    );
  } finally {
    delete globalThis.window;
  }
  globalThis.window = {};
  try {
    assert.doesNotThrow(() => server.assertNeuralServerOnly());
  } finally {
    delete globalThis.window;
  }
}

async function readStatus(responsePromise) {
  const response = await responsePromise;
  await response.body?.cancel();
  return response.status;
}

async function testApiRoute() {
  const server = await import(
    pathToFileURL(
      resolve(
        'packages/ssr/dist/fesm2022/neuralangular-angular-ssr-server.mjs',
      ),
    ).href
  );
  const {
    defineNeuralApiRoute,
    NeuralApiError,
    createNeuralMemoryRateLimitStore,
    redactNeuralSecrets,
    registerNeuralSecretValue,
    toNeuralNodeHandler,
  } = server;
  const origin = 'https://app.example.test';
  const post = (body, headers = {}, url = `${origin}/api/chat`) =>
    new Request(url, {
      method: 'POST',
      headers: {
        origin,
        host: 'app.example.test',
        'sec-fetch-site': 'same-origin',
        'content-type': 'application/json',
        ...headers,
      },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
  const errorCode = async (response) => (await response.json()).error.code;
  const logged = [];
  const onError = (error, info) => logged.push({ error, info });

  const chat = defineNeuralApiRoute({
    name: 'chat',
    methods: ['POST'],
    body: {
      maxBytes: 200,
      parse(value) {
        if (typeof value?.prompt !== 'string' || value.prompt.length === 0) {
          throw new Error(`bad prompt ${JSON.stringify(value)}`);
        }
        if (value.prompt === 'forbidden') {
          throw new NeuralApiError(422, 'prompt_rejected', 'Prompt rejected.');
        }
        return { prompt: value.prompt };
      },
    },
    allowedOrigins: ['https://admin.example.test'],
    onError,
    handler: ({ body, requestId, signal }) => {
      assert.ok(signal instanceof AbortSignal);
      if (body.prompt === 'crash') throw new Error('upstream exploded');
      return { answer: body.prompt.toUpperCase(), requestId };
    },
  });

  // Happy path: JSON in, JSON out, private and nosniff.
  const ok = await chat.fetch(post({ prompt: 'hi' }), { requestId: 'req-1' });
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { answer: 'HI', requestId: 'req-1' });
  assert.equal(ok.headers.get('cache-control'), 'private, no-store');
  assert.equal(ok.headers.get('x-content-type-options'), 'nosniff');

  // Methods: only POST, no CORS preflight.
  for (const method of ['GET', 'OPTIONS', 'PUT']) {
    const response = await chat.fetch(
      new Request(`${origin}/api/chat`, { method }),
    );
    assert.equal(response.status, 405, method);
    assert.equal(response.headers.get('allow'), 'POST');
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  }

  // Cross-origin requests are refused before the body is read.
  for (const headers of [
    { origin: 'https://evil.example' },
    { origin: 'https://app.example.test.evil.example' },
    { origin: 'null' },
    { origin: 'not a url' },
    { origin: undefined, 'sec-fetch-site': 'cross-site' },
    { origin: undefined, 'sec-fetch-site': 'same-site' },
  ]) {
    const clean = Object.fromEntries(
      Object.entries({ ...headers }).filter(([, value]) => value !== undefined),
    );
    const request = post({ prompt: 'hi' }, clean);
    if (headers.origin === undefined) {
      // Rebuild without the default Origin header.
      const stripped = new Headers(request.headers);
      stripped.delete('origin');
      const response = await chat.fetch(
        new Request(request.url, {
          method: 'POST',
          headers: stripped,
          body: '{"prompt":"hi"}',
        }),
      );
      assert.equal(response.status, 403, JSON.stringify(headers));
      continue;
    }
    const response = await chat.fetch(request);
    assert.equal(response.status, 403, JSON.stringify(headers));
    assert.equal(await errorCode(response), 'forbidden_origin');
  }
  // An allowed extra origin, and a non-browser client without Origin, pass.
  assert.equal(
    await readStatus(
      chat.fetch(post({ prompt: 'a' }, { origin: 'https://admin.example.test' })),
    ),
    200,
  );
  assert.equal(
    await readStatus(
      chat.fetch(
        new Request(`${origin}/api/chat`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: '{"prompt":"curl"}',
        }),
      ),
    ),
    200,
  );

  // Bodies: JSON only, size-limited, validated.
  const cases = [
    [
      post('{"prompt":"hi"}', { 'content-type': 'text/plain' }),
      415,
      'unsupported_media_type',
    ],
    [
      post('prompt=hi', {
        'content-type': 'application/x-www-form-urlencoded',
      }),
      415,
      'unsupported_media_type',
    ],
    [post({ prompt: 'x'.repeat(300) }), 413, 'body_too_large'],
    [post('{"prompt":', {}), 400, 'invalid_json'],
    [post({ prompt: 42 }), 400, 'invalid_body'],
    [post({ prompt: 'forbidden' }), 422, 'prompt_rejected'],
    [post('', {}), 400, 'missing_body'],
  ];
  for (const [request, status, code] of cases) {
    const response = await chat.fetch(request);
    assert.equal(response.status, status, code);
    const payload = await response.json();
    assert.equal(payload.error.code, code);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
  }
  // A body with no Content-Length (chunked) is still limited.
  const chunked = new Request(`${origin}/api/chat`, {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json' },
    body: new ReadableStream({
      start(controller) {
        for (let i = 0; i < 10; i += 1) {
          controller.enqueue(
            new TextEncoder().encode('{"prompt":"' + 'y'.repeat(40)),
          );
        }
        controller.close();
      },
    }),
    duplex: 'half',
  });
  assert.equal(chunked.headers.get('content-length'), null);
  assert.equal(await errorCode(await chat.fetch(chunked)), 'body_too_large');

  // Unexpected errors: generic 500 for the client, redacted log for the server.
  const secretValue = 'sk-test-redaction-0123456789abcdef';
  registerNeuralSecretValue(secretValue);
  const leaky = defineNeuralApiRoute({
    methods: ['GET'],
    onError,
    handler: () => {
      throw new Error(`Incorrect API key provided: ${secretValue}`, {
        cause: new Error(`Authorization: Bearer ${secretValue}`),
      });
    },
  });
  logged.length = 0;
  const failed = await leaky.fetch(new Request(`${origin}/api/leaky`), {
    requestId: 'req-500',
  });
  assert.equal(failed.status, 500);
  const failedText = await failed.text();
  assert.equal(failedText.includes(secretValue), false);
  assert.equal(failedText.includes('Incorrect'), false);
  assert.deepEqual(JSON.parse(failedText), {
    error: { code: 'internal_error', message: 'Something went wrong.' },
    requestId: 'req-500',
  });
  assert.equal(logged.length, 1);
  const description = server.describeNeuralError(logged[0].error);
  assert.match(description, /Incorrect API key provided: \[redacted\]/);
  assert.match(description, /Caused by: .*Authorization: Bearer \[redacted\]/s);
  assert.equal(description.includes(secretValue), false);
  assert.equal(
    redactNeuralSecrets(
      `key=${encodeURIComponent(secretValue)} sk-proj-${'a'.repeat(20)}`,
    ),
    'key=[redacted] [redacted]',
  );

  // The default logger is redacted too.
  const originalError = console.error;
  const lines = [];
  console.error = (line) => lines.push(String(line));
  try {
    const defaultLogged = defineNeuralApiRoute({
      name: 'default-log',
      methods: ['GET'],
      handler: () => {
        throw new Error(`boom ${secretValue}`);
      },
    });
    await defaultLogged.fetch(new Request(`${origin}/x`));
  } finally {
    console.error = originalError;
  }
  assert.equal(lines.length, 1);
  assert.match(lines[0], /\[neural-api\] default-log .* boom \[redacted\]/s);
  assert.equal(lines[0].includes(secretValue), false);

  // Rate limit: standard headers, 429 with Retry-After, per key.
  let now = 1_000_000;
  const store = createNeuralMemoryRateLimitStore({ now: () => now });
  const limited = defineNeuralApiRoute({
    methods: ['GET'],
    rateLimit: { limit: 2, windowMs: 60_000, store },
    trustProxyHeaders: true,
    handler: () => ({ ok: true }),
  });
  const realNow = Date.now;
  Date.now = () => now;
  try {
    const fromIp = (ip) =>
      limited.fetch(
        new Request(`${origin}/x`, { headers: { 'x-real-ip': ip } }),
      );
    const first = await fromIp('203.0.113.1');
    assert.equal(first.headers.get('ratelimit-limit'), '2');
    assert.equal(first.headers.get('ratelimit-remaining'), '1');
    assert.equal(first.headers.get('ratelimit-reset'), '60');
    await first.body?.cancel();
    assert.equal(await readStatus(fromIp('203.0.113.1')), 200);
    const blocked = await fromIp('203.0.113.1');
    assert.equal(blocked.status, 429);
    assert.equal(blocked.headers.get('retry-after'), '60');
    assert.equal(await errorCode(blocked), 'rate_limited');
    assert.equal(await readStatus(fromIp('203.0.113.2')), 200);
    now += 60_001;
    assert.equal(await readStatus(fromIp('203.0.113.1')), 200);
  } finally {
    Date.now = realNow;
  }
  // Without trusted proxy headers, spoofed IPs share the socket address.
  const spoofable = defineNeuralApiRoute({
    methods: ['GET'],
    rateLimit: { limit: 1, windowMs: 60_000 },
    trustProxyHeaders: false,
    handler: () => ({ ok: true }),
  });
  const spoof = (ip) =>
    spoofable.fetch(
      new Request(`${origin}/x`, { headers: { 'x-forwarded-for': ip } }),
      { clientIp: '198.51.100.9' },
    );
  assert.equal(await readStatus(spoof('1.1.1.1')), 200);
  assert.equal((await spoof('2.2.2.2')).status, 429);
  // A store that fails denies the request instead of removing the limit.
  logged.length = 0;
  const brokenStore = defineNeuralApiRoute({
    methods: ['GET'],
    onError,
    rateLimit: {
      limit: 5,
      windowMs: 1000,
      store: { increment: () => Promise.reject(new Error('redis down')) },
    },
    handler: () => ({ ok: true }),
  });
  const unavailable = await brokenStore.fetch(new Request(`${origin}/x`));
  assert.equal(unavailable.status, 503);
  assert.equal(logged.length, 1);
  // The memory store stays bounded.
  const bounded = createNeuralMemoryRateLimitStore({
    maxKeys: 3,
    now: () => 5,
  });
  for (let i = 0; i < 10; i += 1) bounded.increment(`k${i}`, 1000);
  assert.equal(bounded.increment('k9', 1000).count, 2);
  assert.equal(bounded.increment('k0', 1000).count, 1);

  // Timeout: 504, the handler's signal aborts, and so does a stalled stream.
  let handlerSignal;
  const slow = defineNeuralApiRoute({
    methods: ['GET'],
    timeoutMs: 50,
    onError: () => undefined,
    handler: ({ signal }) => {
      handlerSignal = signal;
      return new Promise(() => undefined);
    },
  });
  const timedOut = await slow.fetch(new Request(`${origin}/slow`));
  assert.equal(timedOut.status, 504);
  assert.equal(await errorCode(timedOut), 'timeout');
  assert.equal(handlerSignal.aborted, true);
  const stalled = defineNeuralApiRoute({
    methods: ['GET'],
    timeoutMs: 80,
    handler: () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('data: 1\n\n'));
          },
        }),
        { headers: { 'content-type': 'text/event-stream' } },
      ),
  });
  const streamed = await stalled.fetch(new Request(`${origin}/stream`));
  assert.equal(streamed.status, 200);
  const reader = streamed.body.getReader();
  assert.equal(
    new TextDecoder().decode((await reader.read()).value),
    'data: 1\n\n',
  );
  await assert.rejects(reader.read(), (error) => error.code === 'timeout');

  // A client disconnect aborts the handler.
  const disconnect = new AbortController();
  let disconnectedSignal;
  const waiting = defineNeuralApiRoute({
    methods: ['GET'],
    handler: ({ signal }) => {
      disconnectedSignal = signal;
      return new Promise(() => undefined);
    },
  });
  const pending = waiting.fetch(new Request(`${origin}/wait`), {
    signal: disconnect.signal,
  });
  await new Promise((done) => setTimeout(done, 10));
  disconnect.abort();
  assert.equal((await pending).status, 499);
  assert.equal(disconnectedSignal.aborted, true);

  // Handler responses keep their own cache policy; fetch() responses are copied.
  const custom = defineNeuralApiRoute({
    methods: ['GET'],
    handler: () =>
      new Response('ok', {
        headers: { 'cache-control': 'public, max-age=60' },
      }),
  });
  const customResponse = await custom.fetch(new Request(`${origin}/c`));
  assert.equal(
    customResponse.headers.get('cache-control'),
    'public, max-age=60',
  );
  assert.equal(customResponse.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(await customResponse.text(), 'ok');
  const empty = defineNeuralApiRoute({
    methods: ['DELETE'],
    handler: () => undefined,
  });
  assert.equal(
    (
      await empty.fetch(
        new Request(`${origin}/d`, { method: 'DELETE', headers: { origin } }),
      )
    ).status,
    204,
  );
  // A route without a body option refuses a body.
  assert.equal(
    await errorCode(
      await empty.fetch(
        new Request(`${origin}/d`, {
          method: 'DELETE',
          headers: { origin, 'content-type': 'application/json' },
          body: '{}',
        }),
      ),
    ),
    'unexpected_body',
  );

  // Configuration mistakes fail at startup.
  assert.throws(
    () => defineNeuralApiRoute({ methods: [], handler() {} }),
    /methods/,
  );
  assert.throws(
    () => defineNeuralApiRoute({ methods: ['TRACE'], handler() {} }),
    /methods/,
  );
  assert.throws(
    () =>
      defineNeuralApiRoute({
        methods: ['GET'],
        allowedOrigins: ['https://a.test/path'],
        handler() {},
      }),
    /bare origins/,
  );
  assert.throws(
    () =>
      defineNeuralApiRoute({
        methods: ['GET'],
        rateLimit: { limit: 0, windowMs: 1 },
        handler() {},
      }),
    /rateLimit\.limit/,
  );
  assert.throws(
    () => new NeuralApiError(200, 'ok', 'x'),
    /between 400 and 599/,
  );

  // Node and Express adapter.
  const { createServer } = await import('node:http');
  const handler = toNeuralNodeHandler(chat);
  const httpServer = createServer((req, res) => {
    if (req.url === '/parsed') req.body = {};
    res.setHeader('X-Neural-Request-Id', 'node-req-1');
    handler(req, res);
  });
  await new Promise((done) => httpServer.listen(0, '127.0.0.1', done));
  const { port } = httpServer.address();
  const base = `http://127.0.0.1:${port}`;
  const originalConsoleError = console.error;
  console.error = () => undefined;
  try {
    const nodeOk = await fetch(`${base}/api/chat`, {
      method: 'POST',
      headers: { origin: base, 'content-type': 'application/json' },
      body: JSON.stringify({ prompt: 'node' }),
    });
    assert.equal(nodeOk.status, 200);
    assert.deepEqual(await nodeOk.json(), {
      answer: 'NODE',
      requestId: 'node-req-1',
    });
    assert.equal(nodeOk.headers.get('cache-control'), 'private, no-store');
    const nodeCross = await fetch(`${base}/api/chat`, {
      method: 'POST',
      headers: {
        origin: 'https://evil.example',
        'content-type': 'application/json',
      },
      body: '{"prompt":"x"}',
    });
    assert.equal(nodeCross.status, 403);
    const nodeParsed = await fetch(`${base}/parsed`, {
      method: 'POST',
      headers: { origin: base, 'content-type': 'application/json' },
      body: '{"prompt":"x"}',
    });
    assert.equal(nodeParsed.status, 500);
  } finally {
    console.error = originalConsoleError;
    await new Promise((done) => httpServer.close(done));
  }
}

async function testSharedRateLimitStore() {
  const server = await import(
    pathToFileURL(
      resolve(
        'packages/ssr/dist/fesm2022/neuralangular-angular-ssr-server.mjs',
      ),
    ).href
  );
  const {
    createNeuralUpstashRateLimitStore,
    createNeuralRedisRateLimitStore,
    defineNeuralApiRoute,
    NEURAL_RATE_LIMIT_SCRIPT,
  } = server;
  const { createServer } = await import('node:http');
  const token = 'upstash-test-token-0123456789abcdef';

  // A minimal Upstash REST server that runs the rate limit script's logic.
  let clock = 5_000_000;
  const keys = new Map();
  const seenKeys = [];
  let mode = 'ok';
  const upstash = createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      if (mode === 'hang') return;
      res.setHeader('content-type', 'application/json');
      if (req.headers.authorization !== `Bearer ${token}`) {
        res.statusCode = 401;
        res.end(JSON.stringify({ error: 'Unauthorized' }));
        return;
      }
      const [command, script, numKeys, key, windowMs] = JSON.parse(raw);
      assert.equal(command, 'EVAL');
      assert.equal(script, NEURAL_RATE_LIMIT_SCRIPT);
      assert.equal(numKeys, '1');
      seenKeys.push(key);
      if (mode === 'garbage') {
        res.end(JSON.stringify({ result: 'OK' }));
        return;
      }
      let entry = keys.get(key);
      if (!entry || entry.expiresAt <= clock) {
        entry = { count: 0, expiresAt: undefined };
        keys.set(key, entry);
      }
      entry.count += 1;
      if (entry.expiresAt === undefined)
        entry.expiresAt = clock + Number(windowMs);
      res.end(
        JSON.stringify({ result: [entry.count, entry.expiresAt - clock] }),
      );
    });
  });
  await new Promise((done) => upstash.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${upstash.address().port}`;
  const realNow = Date.now;
  Date.now = () => clock;
  const logs = [];
  const onError = (error) => logs.push(server.describeNeuralError(error));

  try {
    // Two serverless instances share one count through the store.
    const makeInstance = (store, name = 'chat') =>
      defineNeuralApiRoute({
        name,
        methods: ['GET'],
        rateLimit: { limit: 3, windowMs: 60_000, store },
        trustProxyHeaders: true,
        onError,
        handler: () => ({ ok: true }),
      });
    const instanceA = makeInstance(
      createNeuralUpstashRateLimitStore({ url, token }),
    );
    const instanceB = makeInstance(
      createNeuralUpstashRateLimitStore({ url, token }),
    );
    const from = (route, ip = '203.0.113.7') =>
      route.fetch(
        new Request('https://app.test/x', { headers: { 'x-real-ip': ip } }),
      );
    assert.equal(await readStatus(from(instanceA)), 200);
    assert.equal(await readStatus(from(instanceB)), 200);
    const third = await from(instanceA);
    assert.equal(third.status, 200);
    assert.equal(third.headers.get('ratelimit-remaining'), '0');
    await third.body?.cancel();
    const blocked = await from(instanceB);
    assert.equal(blocked.status, 429);
    assert.equal(blocked.headers.get('retry-after'), '60');
    // Another client and another route sharing the store count separately.
    assert.equal(await readStatus(from(instanceB, '203.0.113.8')), 200);
    const otherRoute = makeInstance(
      createNeuralUpstashRateLimitStore({ url, token }),
      'images',
    );
    assert.equal(await readStatus(from(otherRoute)), 200);
    // The window ends.
    clock += 60_001;
    assert.equal(await readStatus(from(instanceA)), 200);

    // Redis holds hashed keys, not client IPs or route names.
    assert.ok(
      seenKeys.every((key) => /^neural:rl:[A-Za-z0-9_-]{32}$/.test(key)),
    );
    assert.equal(
      seenKeys.some((key) => key.includes('203.0.113')),
      false,
    );
    assert.equal(new Set(seenKeys).size, 3);
    const plain = createNeuralUpstashRateLimitStore({
      url,
      token,
      hashKeys: false,
      prefix: 'app:',
    });
    await plain.increment('chat:198.51.100.1', 1000);
    assert.equal(seenKeys.at(-1), 'app:chat:198.51.100.1');

    // Failures answer 503 and log without the token.
    const wrongToken = makeInstance(
      createNeuralUpstashRateLimitStore({
        url,
        token: 'wrong-token-0123456789',
      }),
    );
    logs.length = 0;
    const unauthorized = await from(wrongToken);
    assert.equal(unauthorized.status, 503);
    assert.equal(logs.length, 1);
    assert.match(
      logs[0],
      /Upstash rate limit request failed with 401: Unauthorized/,
    );
    assert.equal(logs[0].includes('wrong-token-0123456789'), false);

    mode = 'garbage';
    assert.equal((await from(instanceA)).status, 503);
    mode = 'hang';
    const slow = makeInstance(
      createNeuralUpstashRateLimitStore({ url, token, timeoutMs: 100 }),
    );
    const started = realNow();
    assert.equal((await from(slow)).status, 503);
    assert.ok(
      realNow() - started < 2000,
      'a slow store must not delay requests',
    );

    // failOpen lets requests through and still reports the failure.
    const open = defineNeuralApiRoute({
      name: 'open',
      methods: ['GET'],
      rateLimit: {
        limit: 1,
        windowMs: 1000,
        failOpen: true,
        store: createNeuralUpstashRateLimitStore({
          url,
          token,
          timeoutMs: 100,
        }),
      },
      onError,
      handler: () => ({ ok: true }),
    });
    logs.length = 0;
    const opened = await from(open);
    assert.equal(opened.status, 200);
    assert.equal(opened.headers.get('ratelimit-limit'), null);
    await opened.body?.cancel();
    assert.equal(logs.length, 1);
    mode = 'ok';

    // Configuration: environment fallback and validation.
    const saved = { ...process.env };
    try {
      for (const name of [
        'UPSTASH_REDIS_REST_URL',
        'UPSTASH_REDIS_REST_TOKEN',
        'KV_REST_API_URL',
        'KV_REST_API_TOKEN',
      ]) {
        delete process.env[name];
      }
      assert.throws(
        () => createNeuralUpstashRateLimitStore(),
        /UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN/,
      );
      process.env.KV_REST_API_URL = url;
      process.env.KV_REST_API_TOKEN = token;
      const fromEnv = createNeuralUpstashRateLimitStore();
      assert.equal((await fromEnv.increment('env-key', 1000)).count, 1);
      process.env.UPSTASH_REDIS_REST_URL = 'http://redis.example.com';
      assert.throws(() => createNeuralUpstashRateLimitStore(), /https/);
    } finally {
      for (const name of Object.keys(process.env)) {
        if (!(name in saved)) delete process.env[name];
      }
      Object.assign(process.env, saved);
    }
    assert.throws(
      () =>
        createNeuralUpstashRateLimitStore({
          url: 'https://user:pass@redis.example.com',
          token,
        }),
      /credentials/,
    );
    const secretToken = server.defineNeuralServerEnv(
      { RL_TOKEN: server.neuralEnv.secret() },
      { source: { RL_TOKEN: token } },
    ).RL_TOKEN;
    const withSecret = createNeuralUpstashRateLimitStore({
      url,
      token: secretToken,
    });
    assert.equal((await withSecret.increment('secret-key', 1000)).count, 1);
    assert.equal(server.redactNeuralSecrets(`t=${token}`), 't=[redacted]');

    // The generic Redis store works with any client's eval.
    const calls = [];
    const generic = createNeuralRedisRateLimitStore({
      eval: async (script, evalKeys, args) => {
        calls.push({ script, evalKeys, args });
        return [7, 1500];
      },
    });
    const hit = await generic.increment('k', 2000);
    assert.equal(hit.count, 7);
    assert.equal(hit.resetAt, clock + 1500);
    assert.equal(calls[0].script, NEURAL_RATE_LIMIT_SCRIPT);
    assert.deepEqual(calls[0].args, ['2000']);
    const broken = createNeuralRedisRateLimitStore({
      eval: async () => [0, -2],
    });
    await assert.rejects(broken.increment('k', 1000), /Unexpected/);
  } finally {
    Date.now = realNow;
    upstash.closeAllConnections();
    await new Promise((done) => upstash.close(done));
  }
}

function testServerEntryIsStandalone() {
  // The server entry must load in plain Node.js, outside an Angular build,
  // so it may import Node.js built-ins only.
  const bundlePath = resolve(
    'packages/ssr/dist/fesm2022/neuralangular-angular-ssr-server.mjs',
  );
  const bundle = readFileSync(bundlePath, 'utf8');
  const imports = [
    ...bundle.matchAll(/^import\s.*?from\s+['"]([^'"]+)['"]/gm),
  ].map((match) => match[1]);
  assert.deepEqual(
    imports.filter((name) => !name.startsWith('node:')),
    [],
    `Server entry imports non-built-in modules: ${imports.join(', ')}`,
  );
  const run = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `const m = await import(${JSON.stringify(pathToFileURL(bundlePath).href)});
       const route = m.defineNeuralApiRoute({ methods: ['GET'], handler: () => ({ ok: true }) });
       const response = await route.fetch(new Request('https://a.test/'));
       if (response.status !== 200) process.exit(2);
       await response.body?.cancel();`,
    ],
    { encoding: 'utf8', timeout: 10_000 },
  );
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr);
}
