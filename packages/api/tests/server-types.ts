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
  createLocalApi,
  defineHandler,
  defineProtectedHandler,
  mountApi,
  type ApiRoute,
  type LocalApiContext,
} from '@neuralangular/angular-api/server';
import { provideLocalApi } from '@neuralangular/angular-api/ssr';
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

const order = defineEndpoint({
  id: 'orders.get',
  method: 'GET',
  path: '/api/orders/:id',
  params: product.params,
  protected: true,
  response: z.strictObject({ id: z.string(), owner: z.string() }),
  errors: { order_not_found: 404 },
});
interface User {
  readonly id: string;
  readonly roles: readonly string[];
}
const user = async (): Promise<User | null> => null;
const orders = defineProtectedHandler(order, {
  authenticate: user,
  authorize: ({ identity, params, error }) => {
    if (params.id === '0') throw error('order_not_found', 'x');
    return identity.roles.includes('orders');
  },
  handler: ({ identity, params }) => ({ id: params.id, owner: identity.id }),
});
defineProtectedHandler(order, {
  // The identity is inferred from an inline function too.
  authenticate: ({ request, session }) => {
    const unchecked: unknown = session;
    void unchecked;
    return request.headers.has('cookie') ? { name: 'Ada' } : undefined;
  },
  authorize: async ({ identity }) => identity.name.length > 0,
  handler: ({ identity }) => ({ id: '1', owner: identity.name }),
});
mountApi(express(), [orders], {
  session: (req: express.Request & { user?: User }) => req.user,
});

// @ts-expect-error A protected contract needs a policy.
defineHandler(order, { handler: () => ({ id: '1', owner: 'a' }) });
// @ts-expect-error The policy is missing.
defineProtectedHandler(order, { handler: () => ({ id: '1', owner: 'a' }) });
// @ts-expect-error Signed in is not enough: the rule must be written.
defineProtectedHandler(order, {
  authenticate: user,
  handler: () => ({ id: '1', owner: 'a' }),
});
// @ts-expect-error The contract does not say that it is protected.
defineProtectedHandler(product, {
  authenticate: user,
  authorize: () => true,
  handler: portable,
});
defineHandler(product, {
  // @ts-expect-error An open operation has no identity.
  handler: ({ identity }) => ({ id: identity.id, name: 'x', price: 1 }),
});
defineProtectedHandler(order, {
  // @ts-expect-error The body and the parameters cannot identify the caller.
  authenticate: ({ params }) => params,
  authorize: () => true,
  handler: () => ({ id: '1', owner: 'a' }),
});
defineProtectedHandler(order, {
  // @ts-expect-error An identity is an object, not a bare ID.
  authenticate: () => 'user-1',
  authorize: () => true,
  handler: () => ({ id: '1', owner: 'a' }),
});
defineEndpoint({
  id: 'open',
  method: 'GET',
  path: '/open',
  response: z.string(),
  // @ts-expect-error Leave it out for an open operation.
  protected: false,
});

const localApi = createLocalApi([read, orders], { exclude: ['products.get'] });
const pageContext: LocalApiContext = localApi({
  session: { id: '1' },
  clientIp: '127.0.0.1',
});
void [pageContext, localApi(), provideLocalApi()];

const shared = { ...product, public: true } as const;
defineHandler(defineEndpoint(shared), {
  cacheControl: 'public, max-age=60',
  handler: portable,
});
// @ts-expect-error An answer for everyone cannot need an account.
defineEndpoint({ ...shared, protected: true });
// @ts-expect-error A write has no public answer.
defineEndpoint({ ...shared, method: 'POST' });
