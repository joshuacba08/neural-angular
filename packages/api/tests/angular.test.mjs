import '@angular/compiler';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, before, test } from 'node:test';
import {
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
  withNoXsrfProtection,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {
  computed,
  createEnvironmentInjector,
  effect,
  EnvironmentInjector,
  Injector,
  PLATFORM_ID,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  platformServerTesting,
  ServerTestingModule,
} from '@angular/platform-server/testing';
import ts from 'typescript';
import * as z from 'zod/mini';
import { ContractError, defineEndpoint } from '@neuralangular/angular-api';
import {
  apiMutation,
  apiResource,
  toApiError,
} from '@neuralangular/angular-api/angular';

const data = JSON.parse(
  readFileSync(
    new URL('../../../fixtures/api-architecture/product.json', import.meta.url),
    'utf8',
  ),
);
const product = defineEndpoint({
  id: 'products.get',
  method: 'GET',
  path: '/api/products/:id',
  params: z.strictObject({ id: z.string().check(z.minLength(1)) }),
  response: z.strictObject({
    id: z.string(),
    name: z.string(),
    price: z.number().check(z.nonnegative()),
  }),
});
const other = { id: '7', name: 'Pen', price: 2 };

before(() =>
  TestBed.initTestEnvironment(ServerTestingModule, platformServerTesting()),
);
let controller;
afterEach(() => {
  controller?.verify();
  controller = undefined;
  TestBed.resetTestingModule();
});

function setup(interceptors = []) {
  TestBed.configureTestingModule({
    providers: [
      // The server DOM of these tests has no cookies to read a token from.
      provideHttpClient(withInterceptors(interceptors), withNoXsrfProtection()),
      provideHttpClientTesting(),
    ],
  });
  const http = (controller = TestBed.inject(HttpTestingController));
  return {
    http,
    create: (...args) =>
      TestBed.runInInjectionContext(() => apiResource(...args)),
  };
}

/** Let the resource effect run, and then its promises. */
async function settle() {
  TestBed.tick();
  await new Promise((done) => setTimeout(done));
  TestBed.tick();
}

async function read(status, body) {
  const { http, create } = setup();
  const item = create(product, () => ({ params: { id: '42' } }));
  await settle();
  const request = http.expectOne('/api/products/42');
  if (status === 0) request.error({ type: 'error' });
  else request.flush(body, { status, statusText: 'x' });
  await settle();
  return item;
}

test('the Angular entry imports only Angular and local modules', () => {
  const external = new Set();
  const seen = new Set();
  const visit = (file) => {
    if (seen.has(file.href)) return;
    seen.add(file.href);
    assert.doesNotMatch(file.href, /\/dist\/server\//);
    const source = readFileSync(file, 'utf8');
    for (const { fileName } of ts.preProcessFile(source, true, true)
      .importedFiles) {
      if (fileName.startsWith('.')) visit(new URL(fileName, file));
      else external.add(fileName);
    }
  };
  visit(new URL(import.meta.resolve('@neuralangular/angular-api/angular')));
  assert.deepEqual([...external].sort(), [
    '@angular/common',
    '@angular/common/http',
    '@angular/core',
  ]);
});

test('observe loading, value and reload through the interceptors', async () => {
  const seen = [];
  const { http, create } = setup([
    (request, next) => {
      seen.push(request.method + ' ' + request.urlWithParams);
      return next(request.clone({ setHeaders: { 'X-Probe': 'yes' } }));
    },
  ]);
  const item = create(product, () => ({ params: { id: 'a/b c' } }));
  assert.equal(item.hasValue(), false);
  await settle();
  assert.equal(item.isLoading(), true);
  const url = '/api/products/a%2Fb%20c';
  const first = http.expectOne(url);
  assert.equal(first.request.headers.get('X-Probe'), 'yes');
  first.flush(data.valid);
  await settle();
  assert.equal(item.status(), 'resolved');
  assert.deepEqual(item.value(), data.valid);
  assert.equal(toApiError(item.error()), undefined);

  assert.equal(item.reload(), true);
  await settle();
  assert.equal(item.status(), 'reloading');
  assert.deepEqual(item.value(), data.valid);
  http.expectOne(url).flush({ ...data.valid, price: 9 });
  await settle();
  assert.equal(item.value().price, 9);
  assert.deepEqual(seen, ['GET ' + url, 'GET ' + url]);
});

test('changing A to B cancels A and never shows its value', async () => {
  const { http, create } = setup();
  const id = signal('42');
  const item = create(product, () => ({ params: { id: id() } }));
  await settle();
  const a = http.expectOne('/api/products/42');
  id.set('7');
  await settle();
  assert.equal(a.cancelled, true);
  assert.equal(item.hasValue(), false);
  const b = http.expectOne('/api/products/7');
  b.flush(other);
  await settle();
  assert.deepEqual(item.value(), other);

  // A finished value does not stay visible under the next identifier.
  id.set('404');
  await settle();
  assert.equal(item.value(), undefined);
  http
    .expectOne('/api/products/404')
    .flush(null, { status: 404, statusText: 'x' });
  await settle();
  assert.equal(item.hasValue(), false);
});

test('destroying the owner or the resource cancels the request', async () => {
  const { http, create } = setup();
  const input = () => ({ params: { id: '42' } });
  const injector = createEnvironmentInjector(
    [],
    TestBed.inject(EnvironmentInjector),
  );
  runInInjectionContext(injector, () => apiResource(product, input));
  await settle();
  const owned = http.expectOne('/api/products/42');
  injector.destroy();
  assert.equal(owned.cancelled, true);

  const manual = create(product, input);
  await settle();
  const pending = http.expectOne('/api/products/42');
  manual.destroy();
  assert.equal(pending.cancelled, true);
  await settle();
  assert.equal(manual.status(), 'idle');
});

test('an undefined input stays idle and an invalid one never leaves', async () => {
  const { http } = setup();
  const id = signal(undefined);
  // Outside an injection context, the injector option is required.
  const item = apiResource(
    product,
    () => (id() === undefined ? undefined : { params: { id: id() } }),
    { injector: TestBed.inject(Injector) },
  );
  await settle();
  assert.equal(item.status(), 'idle');
  id.set('..');
  await settle();
  assert.deepEqual(toApiError(item.error()), {
    kind: 'contract',
    code: 'invalid_params',
  });
  http.expectNone(() => true);
  id.set('42');
  await settle();
  http.expectOne('/api/products/42').flush(data.valid);
  await settle();
  assert.deepEqual(item.value(), data.valid);
});

test('optional input and the query keep the contract encoding', async () => {
  const { http, create } = setup();
  const list = defineEndpoint({
    id: 'list',
    method: 'GET',
    path: '/api/products',
    query: {
      schema: z.strictObject({
        tag: z.optional(z.array(z.string())),
        q: z.optional(z.string()),
      }),
      fields: { tag: 'many', q: 'one' },
    },
    response: z.array(z.string()),
  });
  create(list);
  create(list, () => ({ query: { tag: ['b+c', 'a d'], q: '' } }));
  await settle();
  http.expectOne('/api/products').flush([]);
  http.expectOne('/api/products?q=&tag=b%2Bc&tag=a+d').flush([]);
  await settle();
});

for (const [name, body] of [
  ['a wrong price', data.invalid],
  ['an extra field', data.extra],
  ['an empty body', null],
]) {
  test(`a 200 with ${name} is a contract error and never a value`, async () => {
    const item = await read(200, body);
    assert.equal(item.status(), 'error');
    assert.equal(item.hasValue(), false);
    assert.ok(item.error() instanceof ContractError);
    assert.deepEqual(toApiError(item.error()), {
      kind: 'contract',
      code: 'invalid_response',
    });
  });
}

test('a 404 keeps its status, code, message and request ID', async () => {
  const { code, message, status } = data.missing;
  const item = await read(status, {
    error: { code, message },
    requestId: 'request-7',
  });
  assert.deepEqual(toApiError(item.error()), {
    kind: 'http',
    status,
    code,
    message,
    requestId: 'request-7',
  });
});

test('a lost connection is a network error', async () => {
  const item = await read(0);
  assert.deepEqual(toApiError(item.error()), { kind: 'network' });
});

test('error bodies are not trusted', () => {
  const http = (status, error) =>
    toApiError(new HttpErrorResponse({ status, error }));
  for (const body of [
    null,
    '<html>',
    [],
    { error: 'x' },
    { error: { code: 1, message: {} }, requestId: 2 },
  ]) {
    assert.deepEqual(http(502, body), { kind: 'http', status: 502 });
  }
  // The HTML fallback answered: Angular cannot parse the 200 as JSON.
  assert.deepEqual(http(200, { error: new SyntaxError(), text: '<html>' }), {
    kind: 'contract',
    code: 'invalid_response',
  });
  assert.deepEqual(toApiError(new Error('x')), { kind: 'unexpected' });
  assert.equal(toApiError(undefined), undefined);
});

test('a resource refuses any operation that is not a GET', () => {
  const { create } = setup();
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'HEAD']) {
    assert.throws(
      () =>
        create(
          defineEndpoint({ id: 'x', method, path: '/x', response: z.null() }),
        ),
      { code: 'invalid_endpoint' },
    );
  }
});

const createProduct = defineEndpoint({
  id: 'products.create',
  method: 'POST',
  path: '/api/products',
  body: z.strictObject({ name: z.string(), price: z.number() }),
  response: product.response,
  status: 201,
  errors: { name_taken: 409 },
});
const removeProduct = defineEndpoint({
  id: 'products.remove',
  method: 'DELETE',
  path: '/api/products/:id',
  params: product.params,
  status: 204,
});
const draft = { name: 'Notebook', price: 12.5 };

function setupMutation(endpoint, { platform = 'browser', interceptors } = {}) {
  TestBed.configureTestingModule({
    providers: [{ provide: PLATFORM_ID, useValue: platform }],
  });
  const { http } = setup(interceptors);
  return {
    http,
    send: TestBed.runInInjectionContext(() => apiMutation(endpoint)),
  };
}

test('one call sends one request through the interceptors', async () => {
  const seen = [];
  const { http, send } = setupMutation(createProduct, {
    interceptors: [
      (request, next) => {
        seen.push(request.method);
        return next(request);
      },
    ],
  });
  await settle();
  http.expectNone(() => true);
  const first = send({ body: draft });
  const request = http.expectOne('/api/products');
  assert.deepEqual(request.request.body, draft);
  assert.equal(request.request.headers.get('Content-Type'), 'application/json');
  request.flush(data.valid, { status: 201, statusText: 'x' });
  assert.deepEqual(await first, data.valid);
  await settle();
  assert.deepEqual(seen, ['POST']);
});

test('a write without a body in either direction resolves to undefined', async () => {
  const { http, send } = setupMutation(removeProduct);
  const done = send({ params: { id: 'a/b' } });
  const request = http.expectOne('/api/products/a%2Fb');
  assert.equal(request.request.method, 'DELETE');
  assert.equal(request.request.body, null);
  request.flush(null, { status: 204, statusText: 'x' });
  assert.equal(await done, undefined);
});

test('text and null bodies are sent as JSON', async () => {
  const { http, send } = setupMutation(
    defineEndpoint({
      id: 'note',
      method: 'PUT',
      path: '/note',
      body: z.nullable(z.string()),
      status: 204,
    }),
  );
  for (const [body, wire] of [
    ['hi', '"hi"'],
    [null, 'null'],
  ]) {
    const done = send({ body });
    const sent = http.expectOne('/note');
    assert.equal(sent.request.serializeBody(), wire);
    assert.equal(sent.request.headers.get('Content-Type'), 'application/json');
    sent.flush(null, { status: 204, statusText: 'x' });
    await done;
  }
});

test('a failed write is reported once and never retried', async () => {
  const { http, send } = setupMutation(createProduct);
  const attempt = async (respond) => {
    const failure = send({ body: draft }).catch((error) => error);
    respond(http.expectOne('/api/products'));
    const error = toApiError(await failure, createProduct);
    await settle();
    http.expectNone(() => true);
    return error;
  };
  const reply = (status, code) => (request) =>
    request.flush(
      { error: { code, message: 'Text' }, requestId: 'r1' },
      { status, statusText: 'x' },
    );
  const common = { message: 'Text', requestId: 'r1' };
  assert.deepEqual(await attempt(reply(409, 'name_taken')), {
    kind: 'domain',
    status: 409,
    code: 'name_taken',
    ...common,
  });
  // Undeclared codes, another status and inherited names are not domain errors.
  for (const [status, code] of [
    [400, 'invalid_body'],
    [500, 'name_taken'],
    [409, 'toString'],
  ]) {
    assert.deepEqual(await attempt(reply(status, code)), {
      kind: 'http',
      status,
      code,
      ...common,
    });
  }
  assert.deepEqual(
    await attempt((request) => request.error({ type: 'error' })),
    { kind: 'network' },
  );
  assert.deepEqual(await attempt((request) => request.flush(data.invalid)), {
    kind: 'contract',
    code: 'invalid_response',
  });
});

test('an invalid path value rejects without sending', async () => {
  const { http, send } = setupMutation(removeProduct);
  await assert.rejects(send({ params: { id: '..' } }), {
    code: 'invalid_params',
  });
  http.expectNone(() => true);
});

test('signals, templates and effects cannot trigger a write', async () => {
  const { http, send } = setupMutation(createProduct);
  const id = signal(0);
  const derived = computed(() => (id(), send({ body: draft })));
  assert.throws(derived, /NG0?602/);
  const errors = [];
  TestBed.runInInjectionContext(() =>
    effect(() => {
      id();
      try {
        send({ body: draft });
      } catch (error) {
        errors.push(error);
      }
    }),
  );
  await settle();
  id.set(1);
  await settle();
  assert.equal(errors.length, 2);
  http.expectNone(() => true);
});

test('reloading a read never repeats the write', async () => {
  const { http, send } = setupMutation(createProduct);
  const item = TestBed.runInInjectionContext(() =>
    apiResource(product, () => ({ params: { id: '42' } })),
  );
  await settle();
  http.expectOne('/api/products/42').flush(data.valid);
  const done = send({ body: draft });
  http.expectOne('/api/products').flush(data.valid);
  await done;
  item.reload();
  await settle();
  http.expectOne('/api/products/42').flush(data.valid);
  await settle();
  http.expectNone('/api/products');
});

test('destroying the owner does not cancel a write in progress', async () => {
  const { http } = setupMutation(createProduct);
  const injector = createEnvironmentInjector(
    [],
    TestBed.inject(EnvironmentInjector),
  );
  const send = apiMutation(createProduct, { injector });
  const done = send({ body: draft });
  injector.destroy();
  const request = http.expectOne('/api/products');
  assert.equal(request.cancelled, false);
  request.flush(data.valid);
  assert.deepEqual(await done, data.valid);
});

test('a write during server rendering is refused', () => {
  const { http, send } = setupMutation(createProduct, { platform: 'server' });
  assert.throws(() => send({ body: draft }), /products\.create .*server/);
  http.expectNone(() => true);
});

test('a mutation needs an injector and a write method', () => {
  assert.throws(() => apiMutation(createProduct), /NG0?203/);
  assert.throws(() => setupMutation(product), { code: 'invalid_endpoint' });
});
