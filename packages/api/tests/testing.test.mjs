import '@angular/compiler';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';
import * as z from 'zod/mini';
import { ContractError, defineEndpoint } from '@neuralangular/angular-api';
import { toApiError } from '@neuralangular/angular-api/angular';
import { defineHandler } from '@neuralangular/angular-api/server';
import { mockError, mockResponse } from '@neuralangular/angular-api/testing';
import { HttpErrorResponse } from '@angular/common/http';

const create = defineEndpoint({
  id: 'products.create',
  method: 'POST',
  path: '/api/products',
  body: z.strictObject({ name: z.string() }),
  status: 201,
  response: z.strictObject({
    id: z.string(),
    prices: z.array(z.strictObject({ amount: z.number() })),
  }),
  errors: { name_taken: 409 },
});
const sample = { id: '1', prices: [{ amount: 2 }] };

function graph(entry) {
  const seen = new Set();
  const external = new Set();
  const visit = (url) => {
    if (seen.has(url.href)) return;
    seen.add(url.href);
    for (const { fileName } of ts.preProcessFile(
      readFileSync(url, 'utf8'),
      true,
      true,
    ).importedFiles) {
      if (fileName.startsWith('.')) visit(new URL(fileName, url));
      else external.add(fileName);
    }
  };
  visit(new URL(import.meta.resolve('@neuralangular/angular-api' + entry)));
  return { files: [...seen], external: [...external] };
}

test('the testing entry has no dependencies and no other entry imports it', () => {
  assert.deepEqual(graph('/testing').external, []);
  for (const entry of ['', '/angular', '/server']) {
    assert.ok(graph(entry).files.every((file) => !file.includes('/testing/')));
  }
});

test('a sample that meets the contract is returned', () => {
  assert.deepEqual(mockResponse(create, sample), sample);
});

test('a wrong sample names the operation and the field', () => {
  assert.throws(
    () => mockResponse(create, { id: '1', prices: [{ amount: '2' }] }),
    (error) =>
      error.message.includes('products.create') &&
      error.message.includes('prices.0.amount: ') &&
      error.cause instanceof ContractError,
  );
  assert.throws(() => mockResponse(create, { ...sample, internal: 1 }));
  assert.throws(
    () => mockResponse(create, { ...sample, id: undefined }),
    /products\.create/,
  );
});

test('samples that the schema would change, or cannot check, are refused', () => {
  const make = (validate) => ({
    ...create,
    response: { '~standard': { version: 1, vendor: 'test', validate } },
  });
  const trims = make((value) => ({ value: { ...value, id: 'x' } }));
  assert.throws(() => mockResponse(trims, sample), /the schema changes it/);
  const throws = make(() => {
    throw new Error('no');
  });
  assert.throws(() => mockResponse(throws, sample), /schema threw/);
  const later = make(() => Promise.reject(new Error('no')));
  assert.throws(() => mockResponse(later, sample), /asynchronous/);
  // The path of an issue can hold objects with a key.
  const keyed = make(() => ({
    issues: [{ message: 'wrong', path: [{ key: 'id' }] }, { message: 'also' }],
  }));
  assert.throws(() => mockResponse(keyed, sample), /id: wrong; also$/);
});

test('a declared error equals the answer of the server and its client reading', async () => {
  const mock = mockError(create, 'name_taken', 'Taken.');
  const route = defineHandler(create, {
    handler: ({ error }) => {
      throw error('name_taken', 'Taken.');
    },
  });
  const response = await route.fetch(
    new Request('http://localhost/api/products', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"name":"a"}',
    }),
  );
  const real = await response.json();
  assert.equal(mock.status, response.status);
  // HttpTestingController refuses an error without it.
  assert.equal(mock.statusText, 'name_taken');
  assert.deepEqual({ ...real, requestId: mock.body.requestId }, mock.body);

  const caught = new HttpErrorResponse({ ...mock, error: mock.body });
  const error = toApiError(caught, create);
  assert.equal(error.kind, 'domain');
  assert.equal(error.code, 'name_taken');

  for (const code of ['other', 'toString']) {
    assert.throws(() => mockError(create, code), /does not declare/);
  }
});
