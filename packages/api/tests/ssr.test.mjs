import '@angular/compiler';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
  withNoXsrfProtection,
} from '@angular/common/http';
import {
  Component,
  createEnvironmentInjector,
  EnvironmentInjector,
  REQUEST,
  REQUEST_CONTEXT,
  RESPONSE_INIT,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  bootstrapApplication,
  provideClientHydration,
  withHttpTransferCacheOptions,
} from '@angular/platform-browser';
import {
  provideServerRendering,
  renderApplication,
} from '@angular/platform-server';
import {
  platformServerTesting,
  ServerTestingModule,
} from '@angular/platform-server/testing';
import express from 'express';
import ts from 'typescript';
import * as z from 'zod/mini';
import { defineEndpoint } from '@neuralangular/angular-api';
import { apiResource } from '@neuralangular/angular-api/angular';
import {
  createLocalApi,
  defineHandler,
  defineProtectedHandler,
  mountApi,
} from '@neuralangular/angular-api/server';
import { provideLocalApi } from '@neuralangular/angular-api/ssr';

before(() =>
  TestBed.initTestEnvironment(ServerTestingModule, platformServerTesting()),
);
const servers = [];
after(() => {
  for (const server of servers) {
    server.close();
    server.closeAllConnections();
  }
});

const users = {
  ada: { id: 'ada', org: 'north', roles: ['orders'] },
  bob: { id: 'bob', org: 'south', roles: ['orders'] },
  eve: { id: 'eve', org: 'north', roles: [] },
};
const userOf = (cookie) => users[/sid=(\w+)/.exec(cookie ?? '')?.[1]];
const id = z.strictObject({ id: z.string().check(z.maxLength(8)) });
const item = z.strictObject({ id: z.string(), owner: z.string() });
const get = (value) =>
  defineEndpoint({ method: 'GET', response: item, ...value });
const product = get({
  id: 'products.get',
  path: '/api/products/:id',
  params: id,
  errors: { product_not_found: 404 },
});
const latest = get({ id: 'products.latest', path: '/api/products/latest' });
const order = get({
  id: 'orders.get',
  path: '/api/orgs/:org/orders/:id',
  params: z.strictObject({ org: z.string(), id: z.string() }),
  query: {
    schema: z.strictObject({ tag: z.optional(z.array(z.string())) }),
    fields: { tag: 'many' },
  },
  protected: true,
});
const stock = get({
  id: 'stock.get',
  path: '/api/stock/:id',
  params: id,
  query: {
    schema: z.strictObject({ lang: z.optional(z.string()) }),
    fields: { lang: 'one' },
  },
  errors: { product_not_found: 404 },
  public: true,
});
const slow = get({ id: 'slow', path: '/api/slow' });
// Only ends when somebody leaves, unlike `slow`.
const patient = get({ id: 'patient', path: '/api/patient' });
const limited = get({ id: 'limited', path: '/api/limited' });
const create = defineEndpoint({
  id: 'products.create',
  method: 'POST',
  path: '/api/products',
  response: item,
});

/** One server with its routes. `count` has every step that ran. */
async function start({ gate } = {}) {
  const count = { http: 0, authenticate: 0, authorize: 0, handler: 0 };
  const seen = [];
  const handle = (run) => (context) => {
    count.handler += 1;
    seen.push(context);
    return run(context);
  };
  const routes = [
    defineHandler(product, {
      onError: () => undefined,
      handler: handle(({ params, error }) => {
        if (params.id === 'none') throw error('product_not_found', 'None.');
        if (params.id === 'throws') throw new Error('private detail');
        return params.id === 'broken'
          ? { id: 1 }
          : { id: params.id, owner: 'public' };
      }),
    }),
    // Tries to leak its caller in a public answer.
    defineHandler(stock, {
      cacheControl: 'public, max-age=60',
      onError: () => undefined,
      handler: handle(({ params, query, request, clientIp, error }) => {
        if (params.id === 'none') throw error('product_not_found', 'None.');
        if (params.id === 'throws') throw new Error('private detail');
        const caller = [...request.headers.values(), clientIp].join('');
        return { id: params.id, owner: `stock-${query.lang}${caller}` };
      }),
    }),
    defineHandler(latest, {
      handler: handle(() => ({ id: 'latest', owner: 'public' })),
    }),
    defineHandler(create, {
      handler: handle(() => ({ id: 'new', owner: 'public' })),
    }),
    defineHandler(limited, {
      rateLimit: { limit: 2, windowMs: 60_000 },
      handler: handle(() => ({ id: 'limited', owner: 'public' })),
    }),
    defineHandler(patient, {
      onError: () => undefined,
      handler: handle(async ({ signal }) => {
        await once(signal, 'abort');
        return { id: 'late', owner: 'public' };
      }),
    }),
    defineHandler(slow, {
      timeoutMs: 200,
      onError: () => undefined,
      handler: handle(async ({ signal }) => {
        await once(signal, 'abort');
        return { id: 'late', owner: 'public' };
      }),
    }),
    defineProtectedHandler(order, {
      authenticate: async ({ session }) => {
        count.authenticate += 1;
        await gate?.();
        return session;
      },
      authorize: ({ identity, params }) => {
        count.authorize += 1;
        return identity.roles.includes('orders') && identity.org === params.org;
      },
      handler: handle(({ identity, params }) => ({
        id: params.id,
        owner: identity.id,
      })),
    }),
  ];
  const app = express();
  app.use((req, _res, next) => {
    count.http += 1;
    req.user = userOf(req.headers.cookie);
    next();
  });
  mountApi(app, routes, { session: (req) => req.user });
  const server = app.listen(0, '127.0.0.1');
  servers.push(server);
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, routes, count, seen };
}

const context = (page) => ({ session: userOf(page.headers.get('cookie')) });
/** What server.ts does for each page. */
const pageContext = (server, page, { exclude, call = context } = {}) =>
  createLocalApi(server.routes, { exclude })(call(page));

/** The `HttpClient` of one page render. */
function client(server, options = {}) {
  const { user, local = {}, init, request, headers } = options;
  const cookie = user && `sid=${user}`;
  const page = new Request(`${server.base}/page`, {
    headers: { ...(cookie && { cookie }), ...headers },
  });
  const injector = createEnvironmentInjector(
    [
      provideHttpClient(
        withNoXsrfProtection(),
        withInterceptors([
          (req, next) => {
            options.intercepted?.push(req.url);
            // Over the network, send what the browser would send by itself.
            return next(
              local || !cookie ? req : req.clone({ setHeaders: { cookie } }),
            );
          },
        ]),
      ),
      local ? provideLocalApi() : [],
      { provide: REQUEST, useValue: request === null ? null : page },
      {
        provide: REQUEST_CONTEXT,
        useValue:
          'requestContext' in options
            ? options.requestContext
            : local && pageContext(server, page, local),
      },
      { provide: RESPONSE_INIT, useValue: init ?? null },
    ],
    TestBed.inject(EnvironmentInjector),
  );
  const http = injector.get(HttpClient);
  const call = (path, init) =>
    new Promise((resolve) =>
      http.get(server.base + path, { observe: 'response', ...init }).subscribe({
        next: resolve,
        error: resolve,
      }),
    );
  return { http, injector, call };
}

function outcome(result) {
  const failed = result instanceof HttpErrorResponse;
  const body = failed ? result.error : result.body;
  const header = (name) => result.headers.get(name);
  return {
    failed,
    status: result.status,
    ok: result.ok,
    url: result.url,
    body: failed ? { error: body.error, id: typeof body.requestId } : body,
    type: header('content-type'),
    cache: header('cache-control'),
    sniff: header('x-content-type-options'),
    limit: header('ratelimit-limit'),
    remaining: header('ratelimit-remaining'),
    retry: header('retry-after') !== null,
  };
}

test('the SSR entry adds only Angular and rxjs, and the client never imports it', () => {
  const imports = (entry) => {
    const seen = new Set();
    const external = new Set();
    const visit = (file) => {
      if (seen.has(file.href)) return;
      seen.add(file.href);
      const source = readFileSync(file, 'utf8');
      for (const { fileName } of ts.preProcessFile(source, true, true)
        .importedFiles) {
        if (fileName.startsWith('.')) visit(new URL(fileName, file));
        else external.add(fileName);
      }
    };
    visit(new URL(import.meta.resolve(`@neuralangular/angular-api${entry}`)));
    return { external: [...external].sort(), files: [...seen].join() };
  };
  assert.deepEqual(imports('/ssr').external, [
    '@angular/common/http',
    '@angular/core',
    'rxjs',
  ]);
  for (const entry of ['', '/angular', '/testing']) {
    assert.doesNotMatch(imports(entry).files, /dist\/(ssr|server)\//);
  }
  // A second copy of the server would have its own quotas and connections.
  assert.doesNotMatch(imports('/ssr').files, /dist\/server\//);
});

test('HTTP and local answer the same and apply each policy once', async () => {
  const cases = [
    // [user, path, status, authenticate, authorize, handler]
    [undefined, '/api/products/42', 200, 0, 0, 1],
    [undefined, '/api/products/a%2Fb', 200, 0, 0, 1],
    [undefined, '/api/products/latest', 200, 0, 0, 1],
    ['ada', '/api/stock/42?lang=es', 200, 0, 0, 1],
    ['ada', '/api/stock/none', 404, 0, 0, 1],
    [undefined, '/api/products/none', 404, 0, 0, 1],
    [undefined, '/api/products/throws', 500, 0, 0, 1],
    [undefined, '/api/products/broken', 500, 0, 0, 1],
    [undefined, '/api/products/too-long-id', 400, 0, 0, 0],
    [undefined, '/api/products/42?other=1', 400, 0, 0, 0],
    [undefined, '/api/slow', 504, 0, 0, 1],
    [undefined, '/api/limited', 200, 0, 0, 1],
    [undefined, '/api/limited', 200, 0, 0, 1],
    [undefined, '/api/limited', 429, 0, 0, 0],
    [undefined, '/api/orgs/north/orders/1', 401, 1, 0, 0],
    ['eve', '/api/orgs/north/orders/1', 403, 1, 1, 0],
    ['ada', '/api/orgs/south/orders/1', 403, 1, 1, 0],
    ['ada', '/api/orgs/north/orders/1?tag=a&tag=b', 200, 1, 1, 1],
    ['ada', '/api/orgs/north/orders/1?page=1', 400, 1, 0, 0],
  ];
  const [remote, local] = await Promise.all([start(), start()]);
  for (const [user, path, status, authenticate, authorize, handler] of cases) {
    const label = `${user} ${path}`;
    const results = [];
    for (const [server, options] of [
      [remote, { user, local: null }],
      [local, { user }],
    ]) {
      const previous = { ...server.count };
      const result = outcome(await client(server, options).call(path));
      result.url = result.url.replace(server.base, '');
      const { count } = server;
      const steps = Object.fromEntries(
        Object.keys(count).map((key) => [key, count[key] - previous[key]]),
      );
      assert.deepEqual(
        steps,
        { http: server === remote ? 1 : 0, authenticate, authorize, handler },
        label,
      );
      results.push(result);
    }
    assert.equal(results[1].status, status, label);
    assert.deepEqual(results[1], results[0], label);
  }
  assert.equal(local.count.http, 0);
  const [a, b] = [remote, local].map(({ seen }) => seen.at(-1));
  assert.deepEqual(b.query, a.query);
  assert.equal(
    b.request.headers.get('accept'),
    a.request.headers.get('accept'),
  );
});

test('whatever is not eligible keeps HTTP, decided before running', async () => {
  const server = await start();
  const other = await start();
  const ada = { user: 'ada' };
  const orders = '/api/orgs/north/orders/1';
  const cases = [
    ['no page request', { request: null }, '/api/products/42'],
    ['excluded', { local: { exclude: [product.id] } }, '/api/products/42'],
    ['no request context', { ...ada, requestContext: undefined }, orders],
    ['another context', { ...ada, requestContext: { mine: 1 } }, orders],
    ['another response type', {}, '/api/products/42', { responseType: 'text' }],
    ['an unknown path', {}, '/api/other'],
    ['a URL without a read', {}, '/api/products'],
  ];
  for (const [label, options, path, init] of cases) {
    const previous = server.count.http;
    await client(server, options).call(path, init);
    assert.equal(server.count.http, previous + 1, label);
  }
  const before = server.count.http;
  // An excluded template does not affect its more specific neighbor.
  await client(server, { local: { exclude: [product.id] } }).call(latest.path);
  assert.equal(server.count.http, before);

  // The same path of another origin is another server.
  const { http } = client(server);
  await new Promise((resolve) =>
    http
      .get(other.base + '/api/products/42')
      .subscribe({ next: resolve, error: resolve }),
  );
  assert.equal(other.count.http, 1);
  // A write is never taken, even when the same URL is registered.
  await new Promise((resolve) =>
    http
      .post(server.base + '/api/products/42', null)
      .subscribe({ next: resolve, error: resolve }),
  );
  assert.equal(server.count.http, before + 1);

  assert.throws(
    () => createLocalApi(server.routes, { exclude: ['products.gte'] }),
    /exclude: there is no operation products\.gte/,
  );
  assert.throws(
    () => createLocalApi([server.routes[0], server.routes[0]]),
    /both use the ID|both handle GET/,
  );
});

test('the route receives what the browser would send, and the context of the app', async () => {
  const server = await start();
  const intercepted = [];
  const options = {
    user: 'ada',
    intercepted,
    headers: {
      'accept-language': 'es',
      'x-real-ip': '10.0.0.8',
      authorization: 'Basic x',
      'if-none-match': '"page"',
    },
    local: { call: () => ({ clientIp: '10.0.0.7', requestId: 'page-1' }) },
  };
  await client(server, options).call('/api/products/42', {
    headers: { 'X-Trace': 'yes' },
  });
  const { request, clientIp, requestId } = server.seen.at(-1);
  assert.equal(clientIp, '10.0.0.7');
  assert.equal(requestId, 'page-1');
  assert.deepEqual(intercepted, [server.base + '/api/products/42']);
  assert.deepEqual(Object.fromEntries(request.headers), {
    accept: 'application/json, text/plain, */*',
    'accept-language': 'es',
    cookie: 'sid=ada',
    'x-real-ip': '10.0.0.8',
    'x-trace': 'yes',
  });
  await client(server, options).call('/api/products/42', {
    credentials: 'omit',
    headers: { 'Accept-Language': 'fr' },
  });
  const { headers } = server.seen.at(-1).request;
  assert.equal(headers.get('cookie'), null);
  assert.equal(headers.get('accept-language'), 'fr');
});

test('leaving, a client timeout and a destroyed page abort the handler', async () => {
  const server = await start();
  const aborted = async (index) => {
    while (server.seen.length <= index) await new Promise(setImmediate);
    const { signal } = server.seen[index];
    if (!signal.aborted) await once(signal, 'abort');
    return server.count.http;
  };
  const events = [];
  const listen = (http, init) =>
    http.get(server.base + patient.path, init).subscribe({
      next: () => events.push('next'),
      error: (error) => events.push([error.status, error.error?.name]),
    });

  const first = listen(client(server).http);
  await new Promise(setImmediate);
  first.unsubscribe();
  assert.equal(await aborted(0), 0);
  assert.deepEqual(events, []);

  listen(client(server).http, { timeout: 20 });
  assert.equal(await aborted(1), 0);
  assert.deepEqual(events.splice(0), [[0, 'TimeoutError']]);

  const page = client(server);
  listen(page.http);
  await new Promise(setImmediate);
  page.injector.destroy();
  assert.equal(await aborted(2), 0);
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.deepEqual(events, []);

  const leaving = new AbortController();
  listen(
    client(server, {
      local: { call: () => ({ signal: leaving.signal }) },
    }).http,
  );
  await new Promise(setImmediate);
  leaving.abort();
  assert.equal(await aborted(3), 0);
});

test('a page with a protected read cannot be cached for others', async () => {
  const server = await start();
  const headers = () => ({
    'Cache-Control': 'public, s-maxage=300',
    'CDN-Cache-Control': 'public, s-maxage=300',
    'Surrogate-Control': 'max-age=300',
    'Vercel-CDN-Cache-Control': 'public',
    Vary: 'Accept-Language',
  });
  for (const user of ['ada', undefined]) {
    const init = { headers: headers() };
    await client(server, { user, init }).call('/api/orgs/north/orders/1');
    assert.deepEqual(Object.fromEntries(new Headers(init.headers)), {
      'cache-control': 'private, no-store',
      vary: 'Accept-Language',
    });
  }
  const init = { headers: headers() };
  await client(server, { init }).call('/api/products/42');
  assert.deepEqual(init.headers, headers());
});

/** Renders a real page, with the interceptors and providers of Angular. */
function render(server, { user, path = '/orders', local = {}, transfer }) {
  const page = new Request(server.base + path, {
    headers: user ? { cookie: `sid=${user}` } : {},
  });
  const reads = {
    '/orders': [order, () => ({ params: { org: users[user].org, id: '1' } })],
    '/throws': [product, () => ({ params: { id: 'throws' } })],
    '/product': [product, () => ({ params: { id: '42' } })],
    '/stock': [stock, () => ({ params: { id: '42' }, query: { lang: 'es' } })],
    '/stock/none': [stock, () => ({ params: { id: 'none' } })],
    '/stock/throws': [stock, () => ({ params: { id: 'throws' } })],
  };
  class Page {
    item = apiResource(...reads[path]);
  }
  Component({
    selector: 'app-root',
    template: `@if (item.hasValue()) {
        <p>{{ item.value().owner }}:{{ item.value().id }}</p>
      } @else if (item.error()) {
        <p>failed</p>
      }`,
  })(Page);
  const bootstrap = (context) =>
    bootstrapApplication(
      Page,
      {
        providers: [
          provideServerRendering(),
          provideClientHydration(
            ...(transfer ? [withHttpTransferCacheOptions(transfer)] : []),
          ),
          provideHttpClient(),
          local ? provideLocalApi() : [],
        ],
      },
      context,
    );
  return renderApplication(bootstrap, {
    document: '<html><head></head><body><app-root></app-root></body></html>',
    url: page.url,
    allowedHosts: ['127.0.0.1'],
    platformProviders: [
      { provide: REQUEST, useValue: page },
      { provide: REQUEST_CONTEXT, useValue: pageContext(server, page, local) },
    ],
  });
}

test('rendered pages: no internal HTTP, no second attempt, no mixed users', async (t) => {
  const plain = await start();
  assert.match(await render(plain, { path: '/product' }), /<p>public:42<\/p>/);
  assert.match(await render(plain, { path: '/throws' }), /<p>failed<\/p>/);
  assert.deepEqual(plain.count, {
    http: 0,
    authenticate: 0,
    authorize: 0,
    handler: 2,
  });

  // Hold every render until all of them are identifying their user.
  const total = 12;
  let waiting = 0;
  const open = Promise.withResolvers();
  const server = await start({
    gate: () => {
      waiting += 1;
      if (waiting === total) open.resolve();
      return open.promise;
    },
  });
  const warn = t.mock.method(console, 'warn', () => undefined);
  const pages = await Promise.all(
    Array.from({ length: total }, (_, i) =>
      render(server, { user: i % 2 ? 'ada' : 'bob' }),
    ),
  );
  for (const [i, html] of pages.entries()) {
    const [mine, theirs] = i % 2 ? ['ada', 'bob'] : ['bob', 'ada'];
    assert.match(html, new RegExp(`<p>${mine}:1</p>`));
    assert.doesNotMatch(html, new RegExp(theirs));
    // Angular does not copy a private answer into the page data.
    assert.doesNotMatch(html, new RegExp(`"owner"`));
  }
  assert.equal(server.count.http, 0);
  assert.equal(server.count.handler, total);
  assert.equal(warn.mock.callCount(), 0);
});

/** What the page hands to the browser: the bodies of its reads. */
function transferred(html) {
  const state = /<script id="ng-state"[^>]*>(.*?)<\/script>/s.exec(html)?.[1];
  return Object.values(JSON.parse(state ?? '{}')).flatMap((entry) =>
    entry?.u ? [entry.b] : [],
  );
}

test('only a public success travels in the page, without its caller', async () => {
  const server = await start();
  const page = (path, options) => render(server, { path, ...options });
  for (const user of ['ada', 'bob', undefined]) {
    const html = await page('/stock', {
      user,
      local: { call: (page) => ({ ...context(page), clientIp: '10.0.0.7' }) },
    });
    assert.deepEqual(transferred(html), [{ id: '42', owner: 'stock-es' }]);
  }
  for (const path of ['/product', '/throws', '/stock/none', '/stock/throws']) {
    assert.deepEqual(transferred(await page(path)), [], path);
  }
  // Even if the application asks Angular to copy private answers.
  const transfer = {
    includeNonCacheableRequests: true,
    includeRequestsWithCredentials: true,
    includeRequestsWithAuthHeaders: true,
  };
  assert.deepEqual(transferred(await page('/product', { transfer })), []);
  for (const local of [{}, { exclude: [order.id] }]) {
    const html = await page('/orders', { user: 'ada', transfer, local });
    assert.deepEqual(transferred(html), []);
  }
});

test('over HTTP the answer says who may keep it', async () => {
  const { base } = await start();
  const cache = async (path) => {
    const response = await fetch(base + path, {
      headers: { cookie: 'sid=ada' },
    });
    return [response.status, response.headers.get('cache-control')];
  };
  const closed = 'private, no-store';
  assert.deepEqual(await cache('/api/stock/1'), [200, 'public, max-age=60']);
  assert.deepEqual(await cache('/api/stock/none'), [404, closed]);
  assert.deepEqual(await cache('/api/stock/throws'), [500, closed]);
  assert.deepEqual(await cache('/api/stock/1?x=1'), [400, closed]);
  assert.deepEqual(await cache('/api/products/1'), [200, closed]);
  assert.deepEqual(await cache('/api/orgs/north/orders/1'), [200, closed]);

  const options = { handler: () => ({ id: '1', owner: 'x' }) };
  for (const [endpoint, cacheControl] of [
    [product, 'public, max-age=60'],
    [stock, 'max-age=60'],
    [stock, 'public, no-store'],
    [stock, ''],
  ]) {
    assert.throws(
      () => defineHandler(endpoint, { ...options, cacheControl }),
      /cacheControl starts with "public"/,
      cacheControl,
    );
  }
  const plain = await defineHandler(stock, options).fetch(
    new Request(base + '/api/stock/1'),
  );
  await plain.text();
  assert.equal(
    plain.headers.get('cache-control'),
    'public, max-age=0, must-revalidate',
  );
  for (const wrong of [
    { method: 'POST' },
    { protected: true },
    { public: false },
  ]) {
    assert.throws(() => defineEndpoint({ ...stock, ...wrong }));
  }
});
