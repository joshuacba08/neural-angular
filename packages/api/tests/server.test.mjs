import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { request as httpRequest } from 'node:http';
import { test } from 'node:test';
import express from 'express';
import ts from 'typescript';
import * as z from 'zod/mini';
import {
  defineNeuralApiRoute,
  NeuralApiError,
  toNeuralNodeHandler,
} from '@neuralangular/angular-ssr/server';
import {
  buildUrl,
  defineEndpoint,
  parseResponse,
} from '@neuralangular/angular-api';
import { defineHandler, mountApi } from '@neuralangular/angular-api/server';

const data = JSON.parse(
  readFileSync(
    new URL('../../../fixtures/api-architecture/product.json', import.meta.url),
    'utf8',
  ),
);
const id = z.strictObject({ id: z.string().check(z.minLength(1)) });
const product = defineEndpoint({
  id: 'products.get',
  method: 'GET',
  path: '/api/products/:id',
  params: id,
  response: z.strictObject({
    id: z.string(),
    name: z.string(),
    price: z.number().check(z.nonnegative()),
  }),
});
const text = (value) => defineEndpoint({ response: z.string(), ...value });
const reply = (endpoint, value = endpoint.id) =>
  defineHandler(endpoint, { handler: () => value });
const readProduct = (options) =>
  defineHandler(product, {
    handler: ({ params }) => {
      if (params.id !== '42')
        throw new NeuralApiError(
          404,
          'product_not_found',
          'Product not found.',
        );
      return data.valid;
    },
    ...options,
  });
const uuid = /^[0-9a-f-]{36}$/;

async function serve(t, configure) {
  const app = express();
  configure(app);
  app.use((_req, res) => res.send('angular'));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    const closed = once(server, 'close');
    server.close();
    server.closeAllConnections();
    await closed;
  });
  return `http://127.0.0.1:${server.address().port}`;
}

async function assertError(response, status, code, message) {
  assert.equal(response.status, status);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  const body = await response.json();
  assert.match(body.requestId, uuid);
  assert.deepEqual(body, {
    error: { code, message },
    requestId: body.requestId,
  });
  return body.requestId;
}

/** fetch() normalizes the path, so send the exact bytes with node:http. */
async function rawGet(base, path) {
  const { hostname, port } = new URL(base);
  const [response] = await once(
    httpRequest({ hostname, port, path }).end(),
    'response',
  );
  const chunks = await response.toArray();
  return new Response(Buffer.concat(chunks), {
    status: response.statusCode,
    headers: { 'cache-control': response.headers['cache-control'] ?? '' },
  });
}

test('the server entry imports only local modules and the SSR server', () => {
  const external = new Set();
  const seen = new Set();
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
  visit(new URL(import.meta.resolve('@neuralangular/angular-api/server')));
  assert.deepEqual([...external], ['@neuralangular/angular-ssr/server']);
});

test('A1 over HTTP: product, absence and pages that stay with Angular', async (t) => {
  const base = await serve(t, (app) => mountApi(app, [readProduct()]));
  const ok = await fetch(base + buildUrl(product, { params: { id: '42' } }));
  assert.equal(ok.status, 200);
  assert.equal(await ok.text(), JSON.stringify(data.valid));
  assert.equal(ok.headers.get('cache-control'), 'private, no-store');
  assert.equal(ok.headers.get('x-content-type-options'), 'nosniff');
  await assertError(
    await fetch(base + '/api/products/404'),
    404,
    'product_not_found',
    'Product not found.',
  );
  for (const path of [
    '/',
    '/products/42',
    '/api/products',
    '/api/products/',
    '/api/products/42/',
    '/api/products/42/reviews',
    '/API/products/42',
  ]) {
    assert.equal(await (await fetch(base + path)).text(), 'angular', path);
  }
});

test('contracts that share a URL dispatch by method and share one Allow', async (t) => {
  const remove = text({
    id: 'products.remove',
    method: 'DELETE',
    path: '/api/products/:sku',
    params: z.strictObject({ sku: z.string() }),
  });
  const removeProduct = defineHandler(remove, {
    handler: ({ params }) => params.sku,
  });
  const base = await serve(t, (app) =>
    mountApi(app, [readProduct(), removeProduct]),
  );
  const url = base + '/api/products/42';
  assert.deepEqual(await (await fetch(url)).json(), data.valid);
  assert.equal(await (await fetch(url, { method: 'DELETE' })).json(), '42');
  for (const method of ['POST', 'PUT', 'OPTIONS']) {
    const response = await fetch(url, { method });
    assert.equal(response.headers.get('allow'), 'GET, DELETE');
    await assertError(
      response,
      405,
      'method_not_allowed',
      'Method not allowed.',
    );
  }
  assert.equal((await fetch(url, { method: 'HEAD' })).status, 405);

  const registered = [];
  const router = { all: (path) => registered.push(path.source) };
  mountApi(router, [readProduct(), removeProduct]);
  assert.deepEqual(registered, ['^\\/api\\/products\\/[^/]+$']);
  assert.throws(
    () => mountApi(router, [removeProduct, readProduct(), readProduct()]),
    /products\.get .* both handle GET on the same URL/,
  );
  assert.equal(registered.length, 1, 'a rejected list registers nothing');
});

test('a manual registry rejects repeated IDs and ambiguous templates', () => {
  const router = { all: () => assert.fail('nothing should be registered') };
  const at = (id, path, params) =>
    reply(text({ id, method: 'GET', path, ...(params && { params }) }));
  assert.throws(
    () => mountApi(router, [at('same', '/a'), at('same', '/b')]),
    /same \(\/a\) and same \(\/b\) both use the ID same/,
  );
  assert.throws(
    () => mountApi(router, [at('one', '/a/:id', id), at('two', '/:id/b', id)]),
    /one \(\/a\/:id\) and two \(\/:id\/b\) match the same URLs/,
  );
  let count = 0;
  mountApi({ all: () => (count += 1) }, [
    at('any', '/:id/b', id),
    at('exact', '/a/b'),
    at('other', '/:id/c', id),
    at('longer', '/a/:id/b', id),
  ]);
  assert.equal(count, 4);
});

test('static segments win in any order and dots are literal', async (t) => {
  const latest = text({
    id: 'latest',
    method: 'GET',
    path: '/api/products/latest',
  });
  const file = text({ id: 'file', method: 'GET', path: '/data.json' });
  const home = text({ id: 'home', method: 'GET', path: '/' });
  const base = await serve(t, (app) =>
    mountApi(app, [readProduct(), reply(latest), reply(file), reply(home)]),
  );
  const get = async (path) => (await fetch(base + path)).text();
  assert.equal(await get('/api/products/latest'), '"latest"');
  assert.equal(await get('/data.json'), '"file"');
  assert.equal(await get('/dataxjson'), 'angular');
  assert.equal(await get('/'), '"home"');
});

test('invalid input is a 400 and never reaches the handler', async (t) => {
  const calls = [];
  const search = defineEndpoint({
    ...product,
    id: 'search',
    path: '/api/search/:id',
    query: {
      schema: z.strictObject({
        page: z.pipe(
          z.string().check(z.regex(/^[0-9]+$/)),
          z.transform(Number),
        ),
        tag: z.optional(z.array(z.string())),
      }),
      fields: { page: 'one', tag: 'many' },
    },
    response: z.unknown(),
  });
  const base = await serve(t, (app) =>
    mountApi(app, [
      defineHandler(search, {
        handler: ({ params, query }) => {
          calls.push({ params, query });
          return null;
        },
      }),
    ]),
  );
  const ok = await fetch(base + '/api/search/a%2Fb%20%252F?tag=x&page=2');
  assert.equal(ok.status, 200);
  assert.equal(await ok.json(), null);
  assert.deepEqual(calls.splice(0), [
    { params: { id: 'a/b %2F' }, query: { page: 2, tag: ['x'] } },
  ]);
  for (const path of ['/api/search/%zz?page=1', '/api/search/%ff?page=1']) {
    await assertError(
      await rawGet(base, path),
      400,
      'invalid_params',
      'Invalid parameters.',
    );
  }
  for (const query of [
    '',
    '?page=x',
    '?page=1&page=1',
    '?page=1&other=1',
    '?page=1&__proto__=1',
  ]) {
    await assertError(
      await fetch(base + '/api/search/1' + query),
      400,
      'invalid_query',
      'Invalid query.',
    );
  }
  // The URL parser resolves dot segments, even when they are encoded.
  await assertError(
    await rawGet(base, '/api/search/%2e%2e?page=1'),
    404,
    'not_found',
    'Not found.',
  );
  assert.deepEqual(calls, []);
});

test('A3 hides an invalid result behind a generic 500 with a request ID', async (t) => {
  const log = t.mock.method(console, 'error', () => undefined);
  const secret = 'private-provider-value';
  const other = text({ id: 'other', method: 'GET', path: '/other' });
  const failures = [
    () => data.invalid,
    () => data.extra,
    () => ({ ...data.valid, name: undefined, secret }),
    () => undefined,
    () => {
      throw new Error(secret);
    },
    // A broken upstream contract is not the caller's fault.
    () => parseResponse(other, { secret }),
  ];
  const app = await serve(t, (app) =>
    mountApi(
      app,
      failures.map((handler, i) =>
        defineHandler(
          text({ ...product, id: `fail.${i}`, path: `/fail/${i}/:id` }),
          { handler },
        ),
      ),
    ),
  );
  for (const i of failures.keys()) {
    const requestId = await assertError(
      await fetch(`${app}/fail/${i}/42`),
      500,
      'internal_error',
      'Something went wrong.',
    );
    const line = String(log.mock.calls.at(-1).arguments[0]);
    assert.match(line, new RegExp(`fail\\.${i} ${requestId} failed`));
    // The contract failures log a code, never the rejected payload.
    if (i !== 4) {
      assert.match(line, /invalid_response/);
      assert.doesNotMatch(line, new RegExp(`${secret}|12\\.50|internal"`));
    }
  }
  assert.equal(log.mock.callCount(), failures.length);
});

test('a disconnected client aborts the handler and a slow one gets 504', async (t) => {
  const started = Promise.withResolvers();
  const aborted = Promise.withResolvers();
  const slow = (path, timeoutMs, onStart) =>
    defineHandler(text({ id: path, method: 'GET', path }), {
      timeoutMs,
      onError: () => undefined,
      handler: async ({ signal }) => {
        onStart?.();
        await once(signal, 'abort');
        aborted.resolve(signal.reason);
        return 'late';
      },
    });
  const base = await serve(t, (app) =>
    mountApi(app, [slow('/wait', 10_000, started.resolve), slow('/slow', 50)]),
  );
  const client = new AbortController();
  const pending = fetch(base + '/wait', { signal: client.signal });
  await started.promise;
  client.abort();
  await assert.rejects(pending, { name: 'AbortError' });
  await aborted.promise;
  await assertError(
    await fetch(base + '/slow'),
    504,
    'timeout',
    'The request took too long.',
  );
});

test('a body parser mounted first gets a clear diagnostic', async (t) => {
  const log = t.mock.method(console, 'error', () => undefined);
  const base = await serve(t, (app) => {
    app.use(express.json());
    mountApi(app, [readProduct()]);
  });
  const response = await fetch(base + '/api/products/42');
  assert.equal(response.status, 500);
  assert.equal((await response.json()).error.code, 'internal_error');
  assert.match(
    String(log.mock.calls[0].arguments[0]),
    /products\.get: another middleware already read the body.*before express\.json/,
  );
});

test('earlier Express and Neural routes keep working next to the contracts', async (t) => {
  const base = await serve(t, (app) => {
    app.use((_req, res, next) => {
      res.setHeader('X-Neural-Request-Id', 'request-7');
      next();
    });
    app.get('/api/legacy/:id', (req, res) => res.json(req.params));
    app.all(
      '/api/chat',
      toNeuralNodeHandler(
        defineNeuralApiRoute({
          methods: ['POST'],
          body: { parse: (value) => value },
          handler: ({ body }) => body,
        }),
      ),
    );
    mountApi(app, [readProduct()]);
    app.use(express.json());
    app.post('/api/echo', (req, res) => res.json(req.body));
  });
  const post = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"a":1}',
  };
  const json = async (path, init) => (await fetch(base + path, init)).json();
  assert.deepEqual(await json('/api/legacy/1'), { id: '1' });
  assert.deepEqual(await json('/api/chat', post), { a: 1 });
  assert.deepEqual(await json('/api/echo', post), { a: 1 });
  assert.equal((await json('/api/products/1')).requestId, 'request-7');
});

test('the same route answers a Fetch request without Node or Express', async () => {
  const route = readProduct();
  const call = (path, init, context) =>
    route.fetch(new Request('https://example.test' + path, init), context);
  assert.equal(route.endpoint, product);
  assert.deepEqual(await (await call('/api/products/42')).json(), data.valid);
  await assertError(
    await call('/api/products/1'),
    404,
    'product_not_found',
    'Product not found.',
  );
  await assertError(
    await call('/api/products/%zz'),
    400,
    'invalid_params',
    'Invalid parameters.',
  );
  await assertError(
    await call('/api/other/42'),
    404,
    'not_found',
    'Not found.',
  );
  const post = await call('/api/products/42', { method: 'POST' });
  assert.equal(post.headers.get('allow'), 'GET');
  assert.equal(post.status, 405);
  const gone = await call(
    '/api/products/42',
    {},
    { signal: AbortSignal.abort() },
  );
  assert.equal(gone.status, 499);
});

test('a declared body is limited by SSR and validated once by the contract', async () => {
  let validations = 0;
  const count = {
    '~standard': {
      vendor: 'local',
      version: 1,
      validate: (value) => {
        validations += 1;
        return typeof value?.units === 'string'
          ? { value: { units: Number(value.units) } }
          : { issues: [{ message: 'private' }] };
      },
    },
  };
  const create = defineEndpoint({
    id: 'create',
    method: 'POST',
    path: '/api/products',
    body: count,
    response: z.number(),
  });
  const received = [];
  const route = defineHandler(create, {
    maxBodyBytes: 20,
    handler: ({ body }) => {
      received.push(body);
      return body.units;
    },
  });
  const post = (body, headers = {}) =>
    route.fetch(
      new Request('https://example.test/api/products', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body,
      }),
    );
  assert.equal(await (await post('{"units":"2"}')).json(), 2);
  assert.equal(validations, 1);
  assert.deepEqual(received, [{ units: 2 }]);
  for (const body of ['{"units":2}', undefined]) {
    await assertError(
      await post(body),
      400,
      'invalid_body',
      'The body is invalid.',
    );
  }
  assert.equal((await post('{')).status, 400);
  assert.equal((await post(`{"units":"${'2'.repeat(20)}"}`)).status, 413);
  assert.equal(
    (await post('{"units":"2"}', { origin: 'https://evil.test' })).status,
    403,
  );
  assert.equal(received.length, 1);
});

test('writes: declared status, empty body, business errors and zero writes on rejection', async (t) => {
  const log = t.mock.method(console, 'error', () => undefined);
  const store = new Map([['1', { id: '1', name: 'Pen', price: 2 }]]);
  let writes = 0;
  const create = defineEndpoint({
    id: 'products.create',
    method: 'POST',
    path: '/api/products',
    body: z.strictObject({
      name: z.string().check(z.trim(), z.minLength(1)),
      price: z.number().check(z.nonnegative()),
    }),
    response: product.response,
    status: 201,
    errors: { name_taken: 409 },
  });
  const remove = defineEndpoint({
    id: 'products.remove',
    method: 'DELETE',
    path: '/api/products/:id',
    params: id,
    status: 204,
    errors: { product_not_found: 404 },
  });
  const chatty = defineEndpoint({ ...remove, id: 'chatty', path: '/x/:id' });
  const undeclared = defineEndpoint({
    ...remove,
    id: 'undeclared',
    path: '/y/:id',
    errors: undefined,
  });
  const createRoute = (limit) =>
    defineHandler(create, {
      maxBodyBytes: 100,
      rateLimit: { limit, windowMs: 60_000 },
      handler: ({ body, error }) => {
        if ([...store.values()].some(({ name }) => name === body.name))
          throw error('name_taken', 'This name is taken.');
        writes += 1;
        const item = { id: String(store.size + 1), ...body };
        store.set(item.id, item);
        return item;
      },
    });
  const base = await serve(t, (app) =>
    mountApi(app, [
      createRoute(100),
      defineHandler(remove, {
        handler: async ({ params, error }) => {
          if (!store.delete(params.id))
            throw error('product_not_found', 'Product not found.');
        },
      }),
      defineHandler(chatty, { handler: () => ({ secret: 1 }) }),
      defineHandler(undeclared, {
        handler: ({ error }) => {
          throw error('typo', 'x');
        },
      }),
    ]),
  );
  const post = (body, headers = {}, origin = base) =>
    fetch(origin + '/api/products', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body,
    });
  const valid = '{"name":"Lamp","price":5}';

  for (const [status, code, body, headers] of [
    [400, 'invalid_json', '{'],
    [400, 'invalid_body', undefined],
    [400, 'invalid_body', '{"name":"Lamp","price":"5"}'],
    [400, 'invalid_body', '{"name":"  ","price":5}'],
    [400, 'invalid_body', '{"name":"Lamp","price":-1}'],
    [400, 'invalid_body', '{"name":"Lamp","price":5,"admin":true}'],
    [415, 'unsupported_media_type', valid, { 'content-type': 'text/plain' }],
    [413, 'body_too_large', `{"name":"${'x'.repeat(100)}","price":5}`],
    [403, 'forbidden_origin', valid, { origin: 'https://evil.test' }],
    [409, 'name_taken', '{"name":"Pen","price":5}'],
  ]) {
    const response = await post(body, headers);
    assert.equal(response.status, status, code);
    assert.equal(response.headers.get('retry-after'), null);
    assert.equal((await response.json()).error.code, code);
  }
  assert.equal(writes, 0);
  assert.equal(store.size, 1);

  const created = await post('{"name":" Lamp ","price":5}');
  assert.equal(created.status, 201);
  assert.match(created.headers.get('content-type'), /^application\/json/);
  assert.equal(created.headers.get('cache-control'), 'private, no-store');
  assert.equal(created.headers.get('ratelimit-limit'), '100');
  assert.deepEqual(await created.json(), { id: '2', name: 'Lamp', price: 5 });
  assert.equal(writes, 1);

  const send = (path) => fetch(base + path, { method: 'DELETE' });
  const removed = await send('/api/products/2');
  assert.equal(removed.status, 204);
  assert.equal(await removed.text(), '');
  await assertError(
    await send('/api/products/2'),
    404,
    'product_not_found',
    'Product not found.',
  );
  assert.equal(log.mock.callCount(), 0);
  // Untyped mistakes stay generic and are logged.
  assert.equal((await send('/x/1')).status, 500);
  assert.equal((await send('/y/1')).status, 500);
  assert.equal(log.mock.callCount(), 2);

  const limited = await serve(t, (app) => mountApi(app, [createRoute(1)]));
  assert.equal(
    (await post('{"name":"Cup","price":1}', {}, limited)).status,
    201,
  );
  const refused = await post('{"name":"Mug","price":1}', {}, limited);
  assert.equal(refused.status, 429);
  assert.ok(Number(refused.headers.get('retry-after')) > 0);
  assert.equal(writes, 2);
});
