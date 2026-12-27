// Server types against the package declarations and the real Express types.
import {
  defineNeuralApiRoute,
  type NeuralApiRoute,
} from '@neuralangular/angular-ssr/server';
import {
  defineEndpoint,
  type EndpointHandler,
} from '@neuralangular/angular-api';
import {
  defineHandler,
  mountApi,
  type ApiRoute,
} from '@neuralangular/angular-api/server';
import express from 'express';
import * as z from 'zod/mini';
import { product } from './product.js';

const quantity = z.pipe(
  z.string(),
  z.transform((value: string) => Number(value)),
);
const update = defineEndpoint({
  id: 'products.update',
  method: 'PATCH',
  path: '/api/products/:id',
  params: product.params,
  query: {
    schema: z.strictObject({ units: quantity }),
    fields: { units: 'one' },
  },
  body: z.strictObject({ stock: quantity }),
  response: z.strictObject({ total: z.number() }),
});

const read = defineHandler(product, {
  timeoutMs: 1_000,
  handler: ({ params, requestId, signal }) => {
    const text: string = requestId;
    const abort: AbortSignal = signal;
    void [text, abort];
    return { id: params.id, name: 'Notebook', price: 12.5 };
  },
});
const write = defineHandler(update, {
  maxBodyBytes: 1_000,
  handler: async ({ query, body }) => ({ total: query.units + body.stock }),
});
const portable: EndpointHandler<typeof product> = ({ params }) => ({
  id: params.id,
  name: 'Notebook',
  price: 1,
});
const reused: ApiRoute<typeof product> = defineHandler(product, {
  handler: portable,
});
const neural: NeuralApiRoute = read;
mountApi(express(), [read, write]);
mountApi(express.Router(), [reused], { trustProxyHeaders: true });
void neural;

defineHandler(product, {
  // @ts-expect-error The price must be a number.
  handler: ({ params }) => ({ id: params.id, name: 'Notebook', price: '1' }),
});
defineHandler(product, {
  // @ts-expect-error The contract has no such parameter.
  handler: ({ params }) => ({ id: params.sku, name: 'Notebook', price: 1 }),
});
defineHandler(update, {
  // @ts-expect-error The handler receives the number, not the wire text.
  handler: ({ body }) => ({ total: body.stock.length }),
});
defineHandler(product, {
  // @ts-expect-error The contract owns the method.
  methods: ['POST'],
  handler: portable,
});
const plain = defineNeuralApiRoute({ methods: ['GET'], handler: () => 1 });
// @ts-expect-error A route without a contract keeps its explicit app.all mount.
mountApi(express(), [plain]);

const remove = defineEndpoint({
  id: 'products.remove',
  method: 'DELETE',
  path: '/api/products/:id',
  params: product.params,
  status: 204,
  errors: { in_use: 409 },
});
defineHandler(remove, {
  handler: async ({ error, params }) => {
    if (params.id === '1') throw error('in_use', 'In use.');
  },
});
defineHandler(remove, {
  handler: ({ error }) => {
    // @ts-expect-error The contract does not declare this code.
    throw error('missing', 'x');
  },
});
// @ts-expect-error The contract declares no body.
defineHandler(remove, { handler: () => ({ id: '1' }) });
defineHandler(product, {
  handler: ({ error }) => {
    // @ts-expect-error The contract declares no errors.
    throw error('missing', 'x');
  },
});
