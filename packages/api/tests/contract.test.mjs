import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';
import * as z from 'zod/mini';
import {
  buildUrl,
  defineEndpoint,
  parseRequest,
  parseResponse,
  ContractError,
} from '@neuralangular/angular-api';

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
const params = { id: '42' };
const optional = z.optional(z.string());
const search = defineEndpoint({
  ...product,
  query: {
    schema: z.strictObject({
      q: optional,
      tag: z.optional(z.array(z.string())),
      a: optional,
    }),
    fields: { tag: 'many', q: 'one', a: 'one' },
  },
});
const fails = (code, fn) =>
  assert.throws(
    fn,
    (error) => error instanceof ContractError && error.code === code,
  );

test('the emitted ESM graph has only local runtime imports', () => {
  const seen = new Set();
  const root = new URL('../dist/', import.meta.url);
  function visit(file) {
    if (seen.has(file.href)) return;
    seen.add(file.href);
    assert.ok(file.href.startsWith(root.href), file.href);
    const source = readFileSync(file, 'utf8');
    for (const { fileName } of ts.preProcessFile(source, true, true)
      .importedFiles) {
      assert.match(fileName, /^\.\.?\//);
      visit(new URL(fileName, file));
    }
  }
  visit(new URL(import.meta.resolve('@neuralangular/angular-api')));
  assert.ok(seen.size > 1);
});

test('A1 uses only the shared product data and the public entry', () => {
  assert.equal(buildUrl(product, { params }), '/api/products/42');
  assert.deepEqual(parseRequest(product, { params }), { params });
  assert.deepEqual(parseResponse(product, data.valid), data.valid);
  assert.equal(
    buildUrl(
      defineEndpoint({
        id: 'home',
        path: '/',
        method: 'GET',
        response: z.string(),
      }),
    ),
    '/',
  );
});

test('templates and dynamic definitions fail early', () => {
  for (const path of [
    'https://other.test',
    '//host',
    'relative',
    '/a\\b',
    '/a?q=2',
    '/a#x',
    '/a//b',
    '/a/',
    '/.',
    '/..',
    '/%2E%2e',
    '/*',
    '/:id?',
    '/:id/:id',
    '/:id.json',
    '/:1',
    '/:',
  ]) {
    fails('invalid_path', () => defineEndpoint({ ...product, path }));
  }
  for (const method of ['GET', 'HEAD']) {
    fails('invalid_endpoint', () =>
      defineEndpoint({ ...product, method, body: z.string() }),
    );
  }
  for (const override of [
    { method: 'TRACE' },
    { id: '' },
    { params: undefined },
    { path: '/products' },
    { response: {} },
    { response: undefined },
    { response: undefined, status: 200 },
    { status: 204 },
    { status: 299 },
    { errors: null },
    { errors: { Taken: 409 } },
    { errors: { taken: 500 } },
    { errors: { taken: 200 } },
    { errors: { taken: '409' } },
    { query: { ...search.query, fields: { q: 'other' } } },
  ]) {
    fails('invalid_endpoint', () =>
      defineEndpoint({ ...product, ...override }),
    );
  }
});

test('substitute unencoded segments once without changing URL boundaries', () => {
  for (const [id, expected] of [
    ['a/b', 'a%2Fb'],
    ['a b', 'a%20b'],
    ['%2F', '%252F'],
    ['?#&', '%3F%23%26'],
    ['ñ', '%C3%B1'],
  ]) {
    assert.equal(
      buildUrl(product, { params: { id } }),
      '/api/products/' + expected,
    );
  }
  const two = defineEndpoint({
    ...product,
    path: '/:category/items/:id',
    params: z.strictObject({ category: z.string(), id: z.string() }),
  });
  assert.equal(
    buildUrl(two, { params: { id: '2', category: 'a/b' } }),
    '/a%2Fb/items/2',
  );
  for (const input of [
    undefined,
    {},
    { id: '1', sku: 'x' },
    { id: 1 },
    { id: '' },
    { id: '.' },
    { id: '..' },
    { id: '\ud800' },
  ]) {
    fails('invalid_params', () => buildUrl(product, { params: input }));
    fails('invalid_params', () => parseRequest(product, { params: input }));
  }
});

test('query keys are sorted, values retain order and repeated keys round-trip', () => {
  const query = { tag: ['b/a', 'b a', 'b/a'], q: '', a: 'x+y' };
  const url = buildUrl(search, { params, query });
  assert.equal(url, '/api/products/42?a=x%2By&q=&tag=b%2Fa&tag=b+a&tag=b%2Fa');
  assert.deepEqual(
    parseRequest(search, {
      params,
      query: new URL(url, 'https://example.test').searchParams,
    }),
    { params, query },
  );
  assert.equal(
    buildUrl(search, { params, query: { q: undefined, tag: [] } }),
    '/api/products/42',
  );
  assert.deepEqual(
    parseRequest(search, { params, query: [['tag', 'only']] }).query,
    { tag: ['only'] },
  );
  assert.deepEqual(parseRequest(search, { params }).query, {});
});

test('unknown fields and malformed cardinality are rejected at both boundaries', () => {
  for (const query of [
    { extra: undefined },
    { tag: 'a' },
    { tag: [1] },
    { q: ['one'] },
    { q: null },
  ]) {
    fails('invalid_query', () => buildUrl(search, { params, query }));
  }
  for (const query of [
    'q=1&q=2',
    'unknown=1',
    'constructor=1',
    '__proto__=1',
  ]) {
    fails('invalid_query', () =>
      parseRequest(search, { params, query: new URLSearchParams(query) }),
    );
  }
  fails('invalid_query', () =>
    parseRequest(product, { params, query: [['other', 'x']] }),
  );
  fails('invalid_body', () => parseRequest(product, { params, body: {} }));
});

test('transform only on read and never send the transformed value', () => {
  const count = z.pipe(z.string(), z.transform(Number));
  const edit = defineEndpoint({
    ...product,
    method: 'PATCH',
    params: z.strictObject({ id: count }),
    query: {
      schema: z.strictObject({ limit: count }),
      fields: { limit: 'one' },
    },
    body: z.strictObject({ units: count }),
  });
  assert.equal(
    buildUrl(edit, { params: { id: '042' }, query: { limit: '03' } }),
    '/api/products/042?limit=03',
  );
  assert.deepEqual(
    parseRequest(edit, {
      params,
      query: [['limit', '03']],
      body: { units: '2' },
    }),
    { params: { id: 42 }, query: { limit: 3 }, body: { units: 2 } },
  );
  fails('invalid_query', () =>
    parseRequest(edit, { params, body: { units: '2' } }),
  );
  for (const body of [
    undefined,
    { units: '1', internal: true },
    { units: 1 },
  ]) {
    fails('invalid_body', () =>
      parseRequest(edit, { params, query: [['limit', '1']], body }),
    );
  }
});

test('A3 rejects incompatible, stripped, normalized and non-JSON responses', () => {
  for (const row of [data.invalid, data.extra, { ...data.valid, price: -1 }]) {
    fails('invalid_response', () => parseResponse(product, row));
  }
  const custom = (response) => defineEndpoint({ ...product, response });
  fails('invalid_response', () =>
    parseResponse(custom(z.object({ id: z.string() })), data.valid),
  );
  fails('invalid_response', () =>
    parseResponse(
      custom(
        z.pipe(
          z.string(),
          z.transform((s) => s.trim()),
        ),
      ),
      ' text ',
    ),
  );
  assert.deepEqual(
    parseResponse(product, { price: 12.5, name: 'Notebook', id: '42' }),
    data.valid,
  );
  const cycle = {};
  cycle.self = cycle;
  for (const value of [
    new Date(),
    NaN,
    Infinity,
    1n,
    undefined,
    cycle,
    { field: undefined },
    [undefined],
    Object.defineProperty({}, 'toJSON', { value: () => 'changed' }),
    {
      get secret() {
        throw Error('private');
      },
    },
  ]) {
    fails('invalid_response', () => parseResponse(custom(z.unknown()), value));
  }
});

test('Standard Schema is structural, synchronous and reports safe error codes', () => {
  const schema = (validate) => ({
    '~standard': { vendor: 'local', version: 1, validate },
  });
  const endpoint = (validate) =>
    defineEndpoint({ ...product, response: schema(validate) });
  fails('invalid_response', () =>
    parseResponse(
      endpoint(() => null),
      1,
    ),
  );
  assert.equal(
    parseResponse(
      endpoint((value) => ({ value })),
      false,
    ),
    false,
  );
  const nested = { id: '42' };
  const unchanged = endpoint((value) => ({ value }));
  assert.deepEqual(parseResponse(unchanged, [nested, nested]), [
    nested,
    nested,
  ]);
  fails('invalid_response', () =>
    parseResponse(
      endpoint((value) => {
        value.price = 0;
        return { value };
      }),
      { ...data.valid },
    ),
  );
  fails('async_schema_unsupported', () =>
    parseResponse(
      endpoint(async (value) => ({ value })),
      1,
    ),
  );
  fails('async_schema_unsupported', () =>
    parseResponse(
      endpoint(async () => {
        throw Error('private');
      }),
      1,
    ),
  );
  fails('invalid_response', () =>
    parseResponse(
      endpoint(() => ({ issues: [{ message: 'private' }] })),
      1,
    ),
  );
  fails('invalid_response', () =>
    parseResponse(
      endpoint(() => {
        throw Error('private');
      }),
      1,
    ),
  );
});

test('an operation without a response only accepts an empty body', () => {
  const remove = defineEndpoint({
    ...product,
    method: 'DELETE',
    response: undefined,
    status: 204,
    errors: { in_use: 409 },
  });
  assert.ok(Object.isFrozen(remove.errors));
  assert.equal(parseResponse(remove, undefined), undefined);
  assert.equal(parseResponse(remove, null), undefined);
  for (const value of [{}, '', 0, false]) {
    fails('invalid_response', () => parseResponse(remove, value));
  }
});
